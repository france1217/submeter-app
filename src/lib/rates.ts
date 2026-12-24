import { MAX_RATE } from './billing'
import { isMonth, monthOf } from './dates'
import { fail, ok, type Result } from './result'

export interface PresetRate {
  provider: string
  rate: number
  /** 'YYYY-MM' */
  effectiveMonth: string
  sourceUrl: string
  /** True for made-up demo numbers. The app must label these clearly. */
  isSample: boolean
}

function isPresetRate(value: unknown): value is PresetRate {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Record<string, unknown>
  return (
    typeof entry.provider === 'string' &&
    entry.provider.trim() !== '' &&
    typeof entry.rate === 'number' &&
    entry.rate > 0 &&
    entry.rate <= MAX_RATE &&
    typeof entry.effectiveMonth === 'string' &&
    isMonth(entry.effectiveMonth) &&
    typeof entry.sourceUrl === 'string' &&
    /^https?:\/\//.test(entry.sourceUrl) &&
    typeof entry.isSample === 'boolean'
  )
}

/**
 * Checks the contents of rates.json. One bad entry rejects the whole file, so a
 * typo is noticed instead of a provider quietly going missing.
 */
export function parseRatesFile(data: unknown): Result<PresetRate[], 'invalidRatesFile'> {
  const rates = (data as { rates?: unknown } | null)?.rates
  if (!Array.isArray(rates) || rates.length === 0 || !rates.every(isPresetRate)) {
    return fail('invalidRatesFile')
  }
  return ok(rates)
}

/** False means the app should warn that the rate may be outdated. */
export const isRateCurrent = (effectiveMonth: string, today: string) =>
  effectiveMonth === monthOf(today)
