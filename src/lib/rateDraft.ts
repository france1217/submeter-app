import type { RateSource } from '../types'
import { rateFromMainBill, type MainBillError } from './billing'
import { parseMainBillKwh, parsePesoToCentavos, parseRate, type ParseError } from './parse'
import type { PresetRate } from './rates'
import { ok } from './result'

/** What the user picked and typed for the rate. Remembered between readings. */
export interface RateDraft {
  type: RateSource['type']
  /** Provider name of the chosen preset. */
  provider: string
  custom: string
  mainTotal: string
  mainKwh: string
}

export const emptyRateDraft: RateDraft = {
  type: 'custom',
  provider: '',
  custom: '',
  mainTotal: '',
  mainKwh: '',
}

/** Settings and backups come from storage, so check the shape before using it. */
export function isRateDraft(value: unknown): value is RateDraft {
  if (typeof value !== 'object' || value === null) return false
  const draft = value as Record<string, unknown>
  return (
    ['preset', 'custom', 'mainBill'].includes(draft.type as string) &&
    ['provider', 'custom', 'mainTotal', 'mainKwh'].every((key) => typeof draft[key] === 'string')
  )
}

/** The remembered provider, or the first one if it is no longer listed. */
export const findPreset = (presets: readonly PresetRate[], provider: string) =>
  presets.find((preset) => preset.provider === provider) ?? presets[0]

export type RateField = 'preset' | 'custom' | 'mainTotal' | 'mainKwh'
export interface RateDraftError {
  field: RateField
  reason: ParseError | MainBillError | 'noPreset'
}

export interface ResolvedRate {
  rate: number
  source: RateSource
}

type Resolved = { ok: true; value: ResolvedRate } | { ok: false; errors: RateDraftError[] }

/** Turns the rate form into the exact rate to charge, or the reasons it cannot. */
export function resolveRate(draft: RateDraft, presets: readonly PresetRate[]): Resolved {
  if (draft.type === 'preset') {
    const preset = findPreset(presets, draft.provider)
    if (!preset) return { ok: false, errors: [{ field: 'preset', reason: 'noPreset' }] }
    const { rate, provider, effectiveMonth, sourceUrl, isSample } = preset
    return ok({
      rate,
      source: { type: 'preset', provider, effectiveMonth, sourceUrl, isSample },
    })
  }

  if (draft.type === 'custom') {
    const rate = parseRate(draft.custom)
    return rate.ok
      ? ok({ rate: rate.value, source: { type: 'custom' } })
      : { ok: false, errors: [{ field: 'custom', reason: rate.error }] }
  }

  const total = parsePesoToCentavos(draft.mainTotal)
  const kwh = parseMainBillKwh(draft.mainKwh)
  if (total.ok && kwh.ok) {
    const rate = rateFromMainBill(total.value, kwh.value)
    return rate.ok
      ? ok({
          rate: rate.value,
          source: { type: 'mainBill', totalCentavos: total.value, totalKwh: kwh.value },
        })
      : { ok: false, errors: [{ field: 'mainKwh', reason: rate.error }] }
  }
  const errors: RateDraftError[] = []
  if (!total.ok) errors.push({ field: 'mainTotal', reason: total.error })
  if (!kwh.ok) errors.push({ field: 'mainKwh', reason: kwh.error })
  return { ok: false, errors }
}
