import { expect, test } from 'vitest'
import { formatDate, formatKwh, formatMonth, formatPeso, formatRate, formatReading } from './format'

test('formatPeso', () => {
  expect(formatPeso(117000)).toBe('₱1,170.00')
  expect(formatPeso(0)).toBe('₱0.00')
  expect(formatPeso(5)).toBe('₱0.05')
  expect(formatPeso(123456789)).toBe('₱1,234,567.89')
})

test('formatRate shows 2 to 4 decimals', () => {
  expect(formatRate(13)).toBe('₱13.00')
  expect(formatRate(13.0548)).toBe('₱13.0548')
})

test('formatReading and formatKwh', () => {
  expect(formatReading(1340.5)).toBe('1,340.5')
  expect(formatKwh(90)).toBe('90 kWh')
})

test('formatDate and formatMonth', () => {
  expect(formatDate('2026-12-04')).toBe('Dec 4, 2026')
  expect(formatMonth('2026-12')).toBe('December 2026')
})
