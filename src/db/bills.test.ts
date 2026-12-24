// @vitest-environment node
import { beforeEach, expect, test } from 'vitest'
import { emptyRateDraft } from '../lib/rateDraft'
import { addBill, deleteLatestBill, listRoomBills, type NewBill } from './bills'
import { db } from './db'
import { addRoom, setRoomArchived, updateRoom } from './rooms'
import { getRateDraft } from './settings'

const today = '2026-12-24'
const details = {
  name: 'Room 1',
  tenantName: 'Ana',
  occupants: 2,
  startingReading: 1250,
  startingDate: '2026-11-24',
}
let roomId = ''
const input = (changes: Partial<NewBill> = {}): NewBill => ({
  roomId,
  readingDate: today,
  currentReading: 1340,
  manualPrevious: null,
  rate: { rate: 13, source: { type: 'custom' } },
  rateDraft: { ...emptyRateDraft, custom: '13' },
  photo: null,
  ...changes,
})

beforeEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()))
  roomId = await addRoom(details)
})

test('saves the bill, the rate and the last rate option', async () => {
  const id = await addBill(input(), today)
  expect(await db.bills.get(id)).toMatchObject({
    previousReading: 1250,
    previousDate: '2026-11-24',
    kwhUsed: 90,
    rate: 13,
    amountCentavos: 117000,
    paidAt: null,
  })
  expect(await getRateDraft()).toMatchObject({ type: 'custom', custom: '13' })
})

test('the next bill starts from the last one, even on the same day', async () => {
  await addBill(input(), today)
  await addBill(input({ currentReading: 1350 }), today)
  const bills = await listRoomBills(roomId)
  expect(bills.map((bill) => bill.previousReading)).toEqual([1340, 1250])
})

test('old bills keep their names and rate', async () => {
  const id = await addBill(input(), today)
  await updateRoom(roomId, { ...details, tenantName: 'Ben' })
  await addBill(input({ currentReading: 1400, rate: { rate: 20, source: { type: 'custom' } } }), today)
  expect(await db.bills.get(id)).toMatchObject({ tenantName: 'Ana', rate: 13, amountCentavos: 117000 })
})

test('blocks bad readings and saves nothing', async () => {
  const photo = { blob: new Blob(['x']), width: 1, height: 1 }
  await expect(addBill(input({ currentReading: 1000, photo }), today)).rejects.toMatchObject({
    reason: 'currentBelowPrevious',
  })
  await expect(addBill(input({ readingDate: '2026-11-01' }), today)).rejects.toMatchObject({
    reason: 'beforePrevious',
  })
  await setRoomArchived(roomId, true)
  await expect(addBill(input(), today)).rejects.toMatchObject({ reason: 'roomUnavailable' })
  expect(await db.bills.count()).toBe(0)
  expect(await db.photos.count()).toBe(0)
})

test('meter reset uses the typed previous reading', async () => {
  const id = await addBill(input({ currentReading: 40, manualPrevious: 10 }), today)
  expect(await db.bills.get(id)).toMatchObject({ meterReset: true, previousReading: 10, kwhUsed: 30 })
})

test('deletes only the latest bill, together with its photo', async () => {
  const first = await addBill(input(), today)
  const photo = { blob: new Blob(['x']), width: 1, height: 1 }
  const second = await addBill(input({ currentReading: 1400, photo }), today)
  expect(await db.photos.count()).toBe(1)
  expect(await deleteLatestBill(first)).toBe(false)
  expect(await deleteLatestBill(second)).toBe(true)
  expect(await db.photos.count()).toBe(0)
  expect(await listRoomBills(roomId)).toHaveLength(1)
})
