import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate'
import type { Bill, RateSource, Room } from '../types'
import { MAX_RATE, MAX_READING } from './billing'
import { isDate, isMonth } from './dates'
import { isRateDraft, type RateDraft } from './rateDraft'
import { fail, ok, type Result } from './result'

export const BACKUP_VERSION = 1

export interface BackupPhoto {
  id: string
  width: number
  height: number
  bytes: Uint8Array<ArrayBuffer>
}

export interface BackupData {
  exportedAt: string
  rooms: Room[]
  bills: Bill[]
  photos: BackupPhoto[]
  rateDraft: RateDraft | null
}

export type BackupError = 'notABackup' | 'newerVersion' | 'damaged'

const photoPath = (id: string) => `photos/${id}.jpg`

/** One ZIP file: data.json plus the photos as normal JPEGs. */
export function packBackup({ photos, ...data }: BackupData): Uint8Array<ArrayBuffer> {
  const manifest = {
    app: 'submeter',
    version: BACKUP_VERSION,
    ...data,
    photos: photos.map(({ id, width, height }) => ({ id, width, height })),
  }
  const files: Zippable = { 'data.json': strToU8(JSON.stringify(manifest, null, 2)) }
  // JPEGs are already compressed, so they are only stored.
  for (const photo of photos) files[photoPath(photo.id)] = [photo.bytes, { level: 0 }]
  return zipSync(files)
}

type Fields = Record<string, unknown>
const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null
const isText = (value: unknown): value is string => typeof value === 'string'
const isId = (value: unknown) => isText(value) && /^[\w-]{1,64}$/.test(value)
const isTime = (value: unknown) => isText(value) && !Number.isNaN(Date.parse(value))
const isDay = (value: unknown) => isText(value) && isDate(value)
const isBetween = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && value >= min && value <= max
const isCount = (value: unknown, max: number) => Number.isInteger(value) && isBetween(value, 1, max)
const isReading = (value: unknown) => isBetween(value, 0, MAX_READING)
const isCentavos = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0

const isRoom = (value: unknown): value is Room =>
  isObject(value) &&
  isId(value.id) &&
  isText(value.name) &&
  isText(value.tenantName) &&
  isCount(value.occupants, 999) &&
  isReading(value.startingReading) &&
  isDay(value.startingDate) &&
  (value.archivedAt === null || isTime(value.archivedAt)) &&
  isTime(value.createdAt)

function isRateSource(value: unknown): value is RateSource {
  if (!isObject(value)) return false
  if (value.type === 'custom') return true
  if (value.type === 'mainBill') return isCentavos(value.totalCentavos) && isReading(value.totalKwh)
  return (
    value.type === 'preset' &&
    isText(value.provider) &&
    isText(value.effectiveMonth) &&
    isMonth(value.effectiveMonth) &&
    isText(value.sourceUrl) &&
    typeof value.isSample === 'boolean'
  )
}

const isBill = (value: unknown): value is Bill =>
  isObject(value) &&
  isId(value.id) &&
  isId(value.roomId) &&
  isText(value.roomName) &&
  isText(value.tenantName) &&
  isDay(value.previousDate) &&
  isDay(value.readingDate) &&
  isReading(value.previousReading) &&
  isReading(value.currentReading) &&
  typeof value.meterReset === 'boolean' &&
  isReading(value.kwhUsed) &&
  isBetween(value.rate, 0, MAX_RATE) &&
  isRateSource(value.rateSource) &&
  isCentavos(value.amountCentavos) &&
  (value.splitCount === null || isCount(value.splitCount, 999)) &&
  (value.photoId === null || isId(value.photoId)) &&
  (value.paidAt === null || isTime(value.paidAt)) &&
  isTime(value.createdAt)

const isPhotoInfo = (value: unknown): value is Omit<BackupPhoto, 'bytes'> =>
  isObject(value) && isId(value.id) && isCount(value.width, 10_000) && isCount(value.height, 10_000)

const isListOf = <T>(value: unknown, check: (item: unknown) => item is T): value is T[] =>
  Array.isArray(value) && value.every(check)

/** Null if any id repeats. */
function idSet(items: readonly { id: string }[]): Set<string> | null {
  const ids = new Set(items.map((item) => item.id))
  return ids.size === items.length ? ids : null
}

/** Checks the whole file first, so a bad backup is refused before anything is erased. */
export function unpackBackup(file: Uint8Array): Result<BackupData, BackupError> {
  let files: Record<string, Uint8Array<ArrayBuffer>>
  let manifest: unknown
  try {
    files = unzipSync(file) as typeof files
    manifest = JSON.parse(strFromU8(files['data.json']))
  } catch {
    return fail('notABackup')
  }
  if (!isObject(manifest) || manifest.app !== 'submeter' || !Number.isInteger(manifest.version)) {
    return fail('notABackup')
  }
  if ((manifest.version as number) > BACKUP_VERSION) return fail('newerVersion')

  const { exportedAt, rooms, bills, photos, rateDraft } = manifest
  if (
    !isTime(exportedAt) ||
    !isListOf(rooms, isRoom) ||
    !isListOf(bills, isBill) ||
    !isListOf(photos, isPhotoInfo)
  ) {
    return fail('damaged')
  }
  const roomIds = idSet(rooms)
  const photoIds = idSet(photos)
  if (
    !roomIds ||
    !photoIds ||
    !idSet(bills) ||
    !bills.every((bill) => roomIds.has(bill.roomId)) ||
    !bills.every((bill) => bill.photoId === null || photoIds.has(bill.photoId)) ||
    !photos.every((photo) => files[photoPath(photo.id)]?.length > 0)
  ) {
    return fail('damaged')
  }
  return ok({
    exportedAt: exportedAt as string,
    rooms,
    bills,
    photos: photos.map((photo) => ({ ...photo, bytes: files[photoPath(photo.id)] })),
    rateDraft: isRateDraft(rateDraft) ? rateDraft : null,
  })
}

const REMIND_AFTER_DAYS = 30

/** Whether to nudge the user, once there are bills worth protecting. */
export function backupStatus(
  billCount: number,
  lastBackupAt: string | null,
  now: number,
): 'ok' | 'never' | 'old' {
  if (billCount === 0) return 'ok'
  if (!lastBackupAt) return 'never'
  return now - Date.parse(lastBackupAt) > REMIND_AFTER_DAYS * 86_400_000 ? 'old' : 'ok'
}
