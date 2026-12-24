import { expect, test } from 'vitest'
import { checkReadingDate, newestFirst, previousOf, unpaidTotal } from './bills'

test('newestFirst sorts by date, then by time saved', () => {
  const a = { readingDate: '2026-11-01', createdAt: '3' }
  const b = { readingDate: '2026-12-01', createdAt: '1' }
  const c = { readingDate: '2026-12-01', createdAt: '2' }
  expect(newestFirst([a, b, c])).toEqual([c, b, a])
})

test('previousOf uses the last bill, or the starting reading', () => {
  const room = { startingReading: 1250, startingDate: '2026-10-01' }
  expect(previousOf(room, undefined)).toEqual({ reading: 1250, date: '2026-10-01' })
  expect(previousOf(room, { currentReading: 1340, readingDate: '2026-11-01' })).toEqual({
    reading: 1340,
    date: '2026-11-01',
  })
})

test('checkReadingDate', () => {
  const check = (date: string) => checkReadingDate(date, '2026-11-24', '2026-12-24')
  expect(check('2026-12-24')).toBeNull()
  expect(check('2026-11-24')).toBeNull()
  expect(check('2026-12-25')).toBe('future')
  expect(check('2026-11-23')).toBe('beforePrevious')
  expect(check('')).toBe('invalid')
})

test('unpaidTotal ignores paid bills', () => {
  expect(
    unpaidTotal([
      { paidAt: null, amountCentavos: 117000 },
      { paidAt: '2026-12-24', amountCentavos: 500 },
      { paidAt: null, amountCentavos: 1 },
    ]),
  ).toEqual({ count: 2, centavos: 117001 })
})
