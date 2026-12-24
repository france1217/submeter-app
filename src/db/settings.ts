import { emptyRateDraft, isRateDraft, type RateDraft } from '../lib/rateDraft'
import { parseRatesFile, type PresetRate } from '../lib/rates'
import { db } from './db'

export const RATE_DRAFT = 'rateDraft'
const CACHED_RATES = 'cachedRates'
export const LAST_BACKUP = 'lastBackupAt'

const get = async (key: string) => (await db.settings.get(key))?.value

export async function getRateDraft(): Promise<RateDraft> {
  const value = await get(RATE_DRAFT)
  return isRateDraft(value) ? value : emptyRateDraft
}

export async function getCachedRates(): Promise<PresetRate[] | null> {
  const parsed = parseRatesFile({ rates: await get(CACHED_RATES) })
  return parsed.ok ? parsed.value : null
}

export const setCachedRates = (rates: PresetRate[]) =>
  db.settings.put({ key: CACHED_RATES, value: rates })

export async function getLastBackup(): Promise<string | null> {
  const value = await get(LAST_BACKUP)
  return typeof value === 'string' ? value : null
}

export const setLastBackup = (at: string) => db.settings.put({ key: LAST_BACKUP, value: at })
