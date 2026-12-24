import { expect, test } from 'vitest'
import { isRateCurrent, parseRatesFile } from './rates'

const sample = {
  provider: 'SAMPLE Provider',
  rate: 10,
  effectiveMonth: '2026-12',
  sourceUrl: 'https://example.com/rates',
  isSample: true,
}

test('accepts a valid file', () => {
  expect(parseRatesFile({ rates: [sample] })).toEqual({ ok: true, value: [sample] })
})

test.each([
  ['no data', null],
  ['a web page instead of JSON', '<html>'],
  ['no rates', { rates: [] }],
  ['a zero rate', { rates: [{ ...sample, rate: 0 }] }],
  ['a rate typed as text', { rates: [{ ...sample, rate: '10' }] }],
  ['a bad month', { rates: [{ ...sample, effectiveMonth: 'Dec 2026' }] }],
  ['an unsafe link', { rates: [{ ...sample, sourceUrl: 'javascript:alert(1)' }] }],
  ['a missing sample label', { rates: [{ ...sample, isSample: undefined }] }],
  ['one bad entry among good ones', { rates: [sample, {}] }],
])('rejects %s', (_, data) => {
  expect(parseRatesFile(data)).toEqual({ ok: false, error: 'invalidRatesFile' })
})

test('isRateCurrent compares the month', () => {
  expect(isRateCurrent('2026-12', '2026-12-24')).toBe(true)
  expect(isRateCurrent('2026-11', '2026-12-01')).toBe(false)
  expect(isRateCurrent('2025-12', '2026-12-24')).toBe(false)
})
