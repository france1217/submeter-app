import { expect, test } from 'vitest'
import {
  parseMainBillKwh,
  parsePeople,
  parsePesoToCentavos,
  parseRate,
  parseReading,
} from './parse'

test.each([
  ['1340', 1340],
  [' 1340.5 ', 1340.5],
  ['1,340.50', 1340.5],
  ['1,234,567', 1234567],
  ['.5', 0.5],
  ['1340.', 1340],
  ['0', 0],
  ['007', 7],
  ['12.500', 12.5],
])('parseReading accepts "%s"', (text, value) => {
  expect(parseReading(text)).toEqual({ ok: true, value })
})

test.each([
  ['', 'empty'],
  ['   ', 'empty'],
  ['abc', 'notANumber'],
  ['12a', 'notANumber'],
  ['1.2.3', 'notANumber'],
  ['.', 'notANumber'],
  ['13,5', 'notANumber'],
  ['1e5', 'notANumber'],
  ['-5', 'negative'],
  ['1.234', 'tooManyDecimals'],
  ['10000000', 'tooLarge'],
])('parseReading rejects "%s" as %s', (text, error) => {
  expect(parseReading(text)).toEqual({ ok: false, error })
})

test('parseRate allows 4 decimals and rejects zero', () => {
  expect(parseRate('13.0548')).toEqual({ ok: true, value: 13.0548 })
  expect(parseRate('13.05481')).toEqual({ ok: false, error: 'tooManyDecimals' })
  expect(parseRate('0')).toEqual({ ok: false, error: 'mustBeAboveZero' })
  expect(parseRate('1000')).toEqual({ ok: false, error: 'tooLarge' })
})

test('parseMainBillKwh rejects zero', () => {
  expect(parseMainBillKwh('383')).toEqual({ ok: true, value: 383 })
  expect(parseMainBillKwh('0.00')).toEqual({ ok: false, error: 'mustBeAboveZero' })
})

test('parsePesoToCentavos returns exact centavos', () => {
  expect(parsePesoToCentavos('₱5,000.29')).toEqual({ ok: true, value: 500029 })
  expect(parsePesoToCentavos('1.15')).toEqual({ ok: true, value: 115 })
  expect(parsePesoToCentavos('0')).toEqual({ ok: false, error: 'mustBeAboveZero' })
  expect(parsePesoToCentavos('₱')).toEqual({ ok: false, error: 'empty' })
})

test('parsePeople needs a whole number of at least 1', () => {
  expect(parsePeople('3')).toEqual({ ok: true, value: 3 })
  expect(parsePeople('2.5')).toEqual({ ok: false, error: 'mustBeWhole' })
  expect(parsePeople('0')).toEqual({ ok: false, error: 'mustBeAboveZero' })
})
