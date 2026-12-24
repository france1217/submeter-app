import { expect, test } from 'vitest'
import { addMonths, isDate, isMonth, toDateText } from './dates'

test('toDateText uses the local date', () => {
  expect(toDateText(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05')
  expect(toDateText(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
})

test('isDate rejects dates that do not exist', () => {
  expect(isDate('2028-02-29')).toBe(true)
  expect(isDate('2026-02-29')).toBe(false)
  expect(isDate('2026-13-01')).toBe(false)
  expect(isDate('2026-04-31')).toBe(false)
  expect(isDate('12/24/2026')).toBe(false)
})

test('isMonth', () => {
  expect(isMonth('2026-12')).toBe(true)
  expect(isMonth('2026-00')).toBe(false)
})

test('addMonths crosses years', () => {
  expect(addMonths('2026-12', 1)).toBe('2027-01')
  expect(addMonths('2026-01', -1)).toBe('2025-12')
  expect(addMonths('2026-06', -18)).toBe('2024-12')
})
