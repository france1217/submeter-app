import { MAX_RATE, MAX_READING, RATE_DECIMALS, READING_DECIMALS } from './billing'
import { fail, ok, type Result } from './result'

export type ParseError =
  | 'empty'
  | 'notANumber'
  | 'negative'
  | 'tooManyDecimals'
  | 'tooLarge'
  | 'mustBeAboveZero'
  | 'mustBeWhole'

const MAX_MONEY = 999_999_999.99
const MAX_PEOPLE = 999

/**
 * Turns typed text into a number. Accepts "1340", "1,340.5" and ".5". Misplaced
 * commas such as "13,5" are rejected, since guessing could bill 135 for 13.5.
 */
function parseDecimal(text: string, decimals: number, max: number): Result<number, ParseError> {
  const input = text.trim()
  if (input === '') return fail('empty')
  if (/^[-−]/.test(input)) return fail('negative')

  const match = /^(\d+|\d{1,3}(?:,\d{3})+)?(?:\.(\d*))?$/.exec(input)
  const whole = match?.[1]
  const fraction = match?.[2]
  if (!match || (!whole && !fraction)) return fail('notANumber')
  if ((fraction ?? '').replace(/0+$/, '').length > decimals) return fail('tooManyDecimals')

  const value = Number(`${(whole ?? '0').replaceAll(',', '')}.${fraction || '0'}`)
  return value > max ? fail('tooLarge') : ok(value)
}

const aboveZero = (result: Result<number, ParseError>): Result<number, ParseError> =>
  result.ok && result.value === 0 ? fail('mustBeAboveZero') : result

export const parseReading = (text: string) => parseDecimal(text, READING_DECIMALS, MAX_READING)

export const parseRate = (text: string) => aboveZero(parseDecimal(text, RATE_DECIMALS, MAX_RATE))

/** Main bill kWh. Zero is rejected because the rate divides by it. */
export const parseMainBillKwh = (text: string) =>
  aboveZero(parseDecimal(text, READING_DECIMALS, MAX_READING))

/** Peso text to whole centavos. */
export function parsePesoToCentavos(text: string): Result<number, ParseError> {
  const pesos = aboveZero(parseDecimal(text.trim().replace(/^₱\s*/, ''), 2, MAX_MONEY))
  return pesos.ok ? ok(Math.round(pesos.value * 100)) : pesos
}

export function parsePeople(text: string): Result<number, ParseError> {
  const people = aboveZero(parseDecimal(text, 0, MAX_PEOPLE))
  return !people.ok && people.error === 'tooManyDecimals' ? fail('mustBeWhole') : people
}
