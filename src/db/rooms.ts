import type { Room } from '../types'
import { db, newId } from './db'

export type RoomDetails = Pick<
  Room,
  'name' | 'tenantName' | 'occupants' | 'startingReading' | 'startingDate'
>

const byName = (a: Room, b: Room) => a.name.localeCompare(b.name, 'en', { numeric: true })

export async function listRooms(): Promise<Room[]> {
  return (await db.rooms.toArray()).sort(byName)
}

export async function addRoom(details: RoomDetails): Promise<string> {
  const id = newId()
  await db.rooms.add({ ...details, id, archivedAt: null, createdAt: new Date().toISOString() })
  return id
}

/** The starting reading is locked once a bill exists, because that bill used it. */
export async function updateRoom(id: string, details: RoomDetails): Promise<void> {
  await db.transaction('rw', db.rooms, db.bills, async () => {
    const { name, tenantName, occupants } = details
    const hasBills = (await db.bills.where('roomId').equals(id).count()) > 0
    await db.rooms.update(id, hasBills ? { name, tenantName, occupants } : details)
  })
}

export async function setRoomArchived(id: string, archived: boolean): Promise<void> {
  await db.rooms.update(id, { archivedAt: archived ? new Date().toISOString() : null })
}
