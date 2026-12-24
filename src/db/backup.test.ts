// @vitest-environment node
import { strToU8, zipSync } from 'fflate'
import { beforeEach, expect, test } from 'vitest'
import { backupStatus, packBackup, unpackBackup, type BackupData } from '../lib/backup'
import { emptyRateDraft } from '../lib/rateDraft'
import { sampleBill } from '../test/sampleBill'
import { countData, readAllData, replaceAllData } from './backup'
import { db } from './db'

const room = {
  id: 'room1',
  name: 'Room 1',
  tenantName: 'Ana',
  occupants: 2,
  startingReading: 1250,
  startingDate: '2026-11-24',
  archivedAt: null,
  createdAt: '2026-11-24T00:00:00.000Z',
}
const jpeg = new Uint8Array([255, 216, 1, 2, 3])

beforeEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()))
  await db.rooms.add(room)
  await db.bills.add({ ...sampleBill, photoId: 'photo1' })
  await db.photos.add({ id: 'photo1', blob: new Blob([jpeg]), width: 4, height: 3 })
  await db.settings.put({ key: 'rateDraft', value: { ...emptyRateDraft, custom: '13' } })
})

test('export then import brings everything back, including photos', async () => {
  const file = packBackup(await readAllData())
  await Promise.all(db.tables.map((table) => table.clear()))
  await db.rooms.add({ ...room, id: 'other' })

  const backup = unpackBackup(file)
  if (!backup.ok) throw new Error(backup.error)
  await replaceAllData(backup.value)

  expect(await db.rooms.toArray()).toEqual([room])
  expect(await db.bills.toArray()).toEqual([{ ...sampleBill, photoId: 'photo1' }])
  const photo = await db.photos.get('photo1')
  expect(photo).toMatchObject({ width: 4, height: 3 })
  expect(photo?.blob.type).toBe('image/jpeg')
  expect(new Uint8Array(await photo!.blob.arrayBuffer())).toEqual(jpeg)
  expect(await db.settings.get('rateDraft')).toMatchObject({ value: { custom: '13' } })
})

test('a failed import leaves the old data alone', async () => {
  const data = await readAllData()
  await expect(replaceAllData({ ...data, rooms: [room, room] })).rejects.toThrow()
  expect(await countData()).toEqual({ rooms: 1, bills: 1, photos: 1 })
})

test('refuses files that are not backups', () => {
  expect(unpackBackup(strToU8('hello'))).toEqual({ ok: false, error: 'notABackup' })
  expect(unpackBackup(zipSync({ 'a.txt': strToU8('x') }))).toEqual({
    ok: false,
    error: 'notABackup',
  })
  const newer = zipSync({ 'data.json': strToU8('{"app":"submeter","version":99}') })
  expect(unpackBackup(newer)).toEqual({ ok: false, error: 'newerVersion' })
})

test('refuses damaged backups', async () => {
  const data = await readAllData()
  const damaged: Partial<BackupData>[] = [
    { rooms: [] }, // the bill's room is missing
    { photos: [] }, // the bill's photo is missing
    { rooms: [room, room] },
    { rooms: [{ ...room, startingReading: NaN }] },
    { bills: [{ ...sampleBill, readingDate: '2026-02-30' }] },
    { bills: [{ ...sampleBill, amountCentavos: 10.5 }] },
  ]
  for (const changes of damaged) {
    expect(unpackBackup(packBackup({ ...data, ...changes }))).toEqual({
      ok: false,
      error: 'damaged',
    })
  }
  const file = packBackup(data)
  expect(unpackBackup(file.slice(0, file.length / 2)).ok).toBe(false)
})

test('backupStatus', () => {
  const now = Date.parse('2026-12-24T00:00:00Z')
  expect(backupStatus(0, null, now)).toBe('ok')
  expect(backupStatus(1, null, now)).toBe('never')
  expect(backupStatus(1, '2026-12-01T00:00:00Z', now)).toBe('ok')
  expect(backupStatus(1, '2026-11-01T00:00:00Z', now)).toBe('old')
})
