// @vitest-environment node
import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { addRoom, listRooms, setRoomArchived, updateRoom } from './rooms'

const details = {
  name: 'Room 1',
  tenantName: 'Ana',
  occupants: 2,
  startingReading: 1250,
  startingDate: '2026-11-24',
}

beforeEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()))
})

test('adds rooms and lists them in natural name order', async () => {
  await addRoom({ ...details, name: 'Room 10' })
  await addRoom({ ...details, name: 'Room 2' })
  expect((await listRooms()).map((room) => room.name)).toEqual(['Room 2', 'Room 10'])
})

test('archives and restores', async () => {
  const id = await addRoom(details)
  await setRoomArchived(id, true)
  expect((await db.rooms.get(id))?.archivedAt).not.toBeNull()
  await setRoomArchived(id, false)
  expect((await db.rooms.get(id))?.archivedAt).toBeNull()
})

test('the starting reading can change only before the first bill', async () => {
  const id = await addRoom(details)
  await updateRoom(id, { ...details, startingReading: 1000 })
  expect(await db.rooms.get(id)).toMatchObject({ startingReading: 1000 })

  await db.bills.add({ id: 'b', roomId: id } as never)
  await updateRoom(id, { ...details, name: 'Bago', startingReading: 5 })
  expect(await db.rooms.get(id)).toMatchObject({ name: 'Bago', startingReading: 1000 })
})
