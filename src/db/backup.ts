import type { BackupData } from '../lib/backup'
import type { Photo } from '../types'
import { db } from './db'
import { getRateDraft, LAST_BACKUP, RATE_DRAFT } from './settings'

export async function countData() {
  const [rooms, bills, photos] = await Promise.all([
    db.rooms.count(),
    db.bills.count(),
    db.photos.count(),
  ])
  return { rooms, bills, photos }
}

export async function readAllData(): Promise<BackupData> {
  const [rooms, bills, photos, rateDraft] = await db.transaction(
    'r',
    [db.rooms, db.bills, db.photos, db.settings],
    () =>
      Promise.all([db.rooms.toArray(), db.bills.toArray(), db.photos.toArray(), getRateDraft()]),
  )
  return {
    exportedAt: new Date().toISOString(),
    rooms,
    bills,
    photos: await Promise.all(
      photos.map(async ({ blob, ...photo }) => ({
        ...photo,
        bytes: new Uint8Array(await blob.arrayBuffer()),
      })),
    ),
    rateDraft,
  }
}

/** All or nothing: if any part fails, the old data stays as it was. */
export async function replaceAllData(data: BackupData): Promise<void> {
  const photos: Photo[] = data.photos.map(({ bytes, ...photo }) => ({
    ...photo,
    blob: new Blob([bytes], { type: 'image/jpeg' }),
  }))
  await db.transaction('rw', [db.rooms, db.bills, db.photos, db.settings], async () => {
    await Promise.all([db.rooms.clear(), db.bills.clear(), db.photos.clear()])
    await db.rooms.bulkAdd(data.rooms)
    await db.bills.bulkAdd(data.bills)
    await db.photos.bulkAdd(photos)
    if (data.rateDraft) await db.settings.put({ key: RATE_DRAFT, value: data.rateDraft })
    await db.settings.put({ key: LAST_BACKUP, value: data.exportedAt })
  })
}
