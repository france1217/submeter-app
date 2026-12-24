import { fail, ok, type Result } from './result'

/** Readings and kWh keep up to 2 decimals, rates up to 4. */
export const READING_DECIMALS = 2
export const RATE_DECIMALS = 4
export const MAX_READING = 9_999_999.99
export const MAX_RATE = 999.9999

const READING_SCALE = 10 ** READING_DECIMALS
const RATE_SCALE = 10 ** RATE_DECIMALS

// All math below runs on whole numbers. Plain decimals drift in JavaScript
// (0.1 + 0.2 = 0.30000000000000004), which can put a bill off by a centavo.
const scale = (value: number, factor: number) => BigInt(Math.round(value * factor))

/** Divides two non-negative whole numbers, rounding halves up. */
const divideRounded = (top: bigint, bottom: bigint) => (top * 2n + bottom) / (bottom * 2n)

const isReading = (value: number) => Number.isFinite(value) && value >= 0 && value <= MAX_READING
const isRate = (value: number) => Number.isFinite(value) && value > 0 && value <= MAX_RATE

export type BillError = 'invalidReading' | 'invalidRate' | 'currentBelowPrevious'

export interface BillInput {
  previous: number
  current: number
  rate: number
}

export interface BillResult {
  kwhUsed: number
  amountCentavos: number
}

/** kWh used = current - previous. */
export function computeKwh(
  previous: number,
  current: number,
): Result<number, 'invalidReading' | 'currentBelowPrevious'> {
  if (!isReading(previous) || !isReading(current)) return fail('invalidReading')
  const used = scale(current, READING_SCALE) - scale(previous, READING_SCALE)
  if (used < 0n) return fail('currentBelowPrevious')
  return ok(Number(used) / READING_SCALE)
}

/** Amount = kWh used x rate, rounded to the nearest centavo. */
export function computeBill({ previous, current, rate }: BillInput): Result<BillResult, BillError> {
  const kwh = computeKwh(previous, current)
  if (!kwh.ok) return kwh
  if (!isRate(rate)) return fail('invalidRate')

  const product = scale(kwh.value, READING_SCALE) * scale(rate, RATE_SCALE)
  const unitsPerCentavo = BigInt((READING_SCALE * RATE_SCALE) / 100)
  return ok({
    kwhUsed: kwh.value,
    amountCentavos: Number(divideRounded(product, unitsPerCentavo)),
  })
}

export type MainBillError = 'invalidTotal' | 'invalidKwh' | 'zeroKwh' | 'rateOutOfRange'

/**
 * Rate = main bill total / main bill kWh, rounded to 4 decimals. Bills use this
 * rounded rate, so a tenant can recheck the amount from the rate they see.
 */
export function rateFromMainBill(
  totalCentavos: number,
  totalKwh: number,
): Result<number, MainBillError> {
  if (!Number.isSafeInteger(totalCentavos) || totalCentavos <= 0) return fail('invalidTotal')
  if (!isReading(totalKwh)) return fail('invalidKwh')
  const kwh = scale(totalKwh, READING_SCALE)
  if (kwh === 0n) return fail('zeroKwh')

  const centavosToRate = BigInt((READING_SCALE * RATE_SCALE) / 100)
  const rate = Number(divideRounded(BigInt(totalCentavos) * centavosToRate, kwh)) / RATE_SCALE
  return isRate(rate) ? ok(rate) : fail('rateOutOfRange')
}

/**
 * Splits an amount so the shares add up exactly. The first shares each take one
 * leftover centavo: 10000 / 3 = [3334, 3333, 3333].
 */
export function splitAmount(
  amountCentavos: number,
  people: number,
): Result<number[], 'invalidAmount' | 'invalidPeople'> {
  if (!Number.isSafeInteger(amountCentavos) || amountCentavos < 0) return fail('invalidAmount')
  if (!Number.isInteger(people) || people < 1 || people > 999) return fail('invalidPeople')
  const share = Math.floor(amountCentavos / people)
  const leftover = amountCentavos % people
  return ok(Array.from({ length: people }, (_, i) => (i < leftover ? share + 1 : share)))
}
