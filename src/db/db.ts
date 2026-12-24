import Dexie, { type EntityTable } from 'dexie'
import type { Bill, Photo, Room, Setting } from '../types'

export const db = new Dexie('submeter') as Dexie & {
  rooms: EntityTable<Room, 'id'>
  bills: EntityTable<Bill, 'id'>
  photos: EntityTable<Photo, 'id'>
  settings: EntityTable<Setting, 'key'>
}

db.version(1).stores({
  rooms: 'id',
  bills: 'id, roomId, [roomId+readingDate]',
  photos: 'id',
  settings: 'key',
})

/** crypto.randomUUID needs HTTPS, so it is missing when testing over Wi-Fi. */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
