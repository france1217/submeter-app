import { getCachedRates, setCachedRates } from '../db/settings'
import { parseRatesFile, type PresetRate } from '../lib/rates'

export interface LoadedRates {
  rates: PresetRate[]
  /** True when offline or the file is broken, so an older saved copy is shown. */
  fromCache: boolean
}

/** Gets rates.json, keeping the last good copy for offline use. Null if neither works. */
export async function loadRates(): Promise<LoadedRates | null> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}rates.json`, {
      cache: 'no-cache',
      signal: AbortSignal.timeout(6000),
    })
    const parsed = response.ok ? parseRatesFile(await response.json()) : null
    if (parsed?.ok) {
      await setCachedRates(parsed.value)
      return { rates: parsed.value, fromCache: false }
    }
  } catch {
    // Offline, too slow, or not JSON. Use the saved copy.
  }
  const cached = await getCachedRates()
  return cached && { rates: cached, fromCache: true }
}
