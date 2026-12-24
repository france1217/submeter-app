import { computeBill, type BillError } from '../lib/billing'
import { checkReadingDate, newestFirst, previousOf, type DateError } from '../lib/bills'
import type { RateDraft, ResolvedRate } from '../lib/rateDraft'
import type { Bill, Photo } from '../types'
import { db, newId } from './db'
import { RATE_DRAFT } from './settings'

export interface NewBill {
  roomId: string
  readingDate: string
  currentReading: number
  /** Set only when the meter was replaced or reset. */
  manualPrevious: number | null
  rate: ResolvedRate
  rateDraft: RateDraft
  photo: Omit<Photo, 'id'> | null
}

export class SaveBillError extends Error {
  readonly reason: BillError | DateError | 'roomUnavailable'
  constructor(reason: SaveBillError['reason']) {
    super(reason)
    this.reason = reason
  }
}

export const listRoomBills = async (roomId: string): Promise<Bill[]> =>
  newestFirst(await db.bills.where('roomId').equals(roomId).toArray())

/** Recomputes everything from stored data, so a stale screen cannot save a wrong bill. */
export async function addBill(input: NewBill, today: string): Promise<string> {
  const id = newId()
  await db.transaction('rw', db.rooms, db.bills, db.photos, db.settings, async () => {
    const room = await db.rooms.get(input.roomId)
    if (!room || room.archivedAt) throw new SaveBillError('roomUnavailable')

    const latest = (await listRoomBills(room.id)).at(0)
    const previous = previousOf(room, latest)
    const dateError = checkReadingDate(input.readingDate, previous.date, today)
    if (dateError) throw new SaveBillError(dateError)

    const previousReading = input.manualPrevious ?? previous.reading
    const result = computeBill({
      previous: previousReading,
      current: input.currentReading,
      rate: input.rate.rate,
    })
    if (!result.ok) throw new SaveBillError(result.error)

    let photoId: string | null = null
    if (input.photo) {
      photoId = newId()
      await db.photos.add({ ...input.photo, id: photoId })
    }
    // Always later than the last bill, even if the phone's clock moved back.
    const createdAt = Math.max(Date.now(), latest ? Date.parse(latest.createdAt) + 1 : 0)
    await db.bills.add({
      id,
      roomId: room.id,
      roomName: room.name,
      tenantName: room.tenantName,
      previousDate: previous.date,
      readingDate: input.readingDate,
      previousReading,
      currentReading: input.currentReading,
      meterReset: input.manualPrevious !== null,
      ...result.value,
      rate: input.rate.rate,
      rateSource: input.rate.source,
      splitCount: null,
      photoId,
      paidAt: null,
      createdAt: new Date(createdAt).toISOString(),
    })
    await db.settings.put({ key: RATE_DRAFT, value: input.rateDraft })
  })
  return id
}

export const setBillPaid = (id: string, paid: boolean) =>
  db.bills.update(id, { paidAt: paid ? new Date().toISOString() : null })

export const setBillSplit = (id: string, splitCount: number | null) =>
  db.bills.update(id, { splitCount })

/** Only the latest bill can go, because later bills start from its reading. */
export async function deleteLatestBill(id: string): Promise<boolean> {
  return db.transaction('rw', db.bills, db.photos, async () => {
    const bill = await db.bills.get(id)
    if (!bill) return false
    const latest = (await listRoomBills(bill.roomId)).at(0)
    if (latest?.id !== id) return false
    await db.bills.delete(id)
    if (bill.photoId) await db.photos.delete(bill.photoId)
    return true
  })
}
