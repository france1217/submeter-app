/** Asks the browser not to delete our data when the phone is low on space. */
export async function requestPersistentStorage(): Promise<void> {
  try {
    await navigator.storage?.persist?.()
  } catch {
    // Not supported. Backups are still available.
  }
}
