import { expect, test } from 'vitest'
import { monthlyUsage, niceMax } from './history'

const bill = (readingDate: string, kwhUsed: number) => ({ readingDate, kwhUsed })

test('no bills gives no months', () => {
  expect(monthlyUsage([])).toEqual([])
})

test('adds bills in the same month without drift, in any order', () => {
  expect(
    monthlyUsage([bill('2026-12-20', 0.2), bill('2026-11-05', 80), bill('2026-12-02', 0.1)]),
  ).toEqual([
    { month: '2026-11', kwh: 80 },
    { month: '2026-12', kwh: 0.3 },
  ])
})

test('a month without a reading is null, not zero', () => {
  expect(monthlyUsage([bill('2026-12-01', 0), bill('2026-10-01', 50)])).toEqual([
    { month: '2026-10', kwh: 50 },
    { month: '2026-11', kwh: null },
    { month: '2026-12', kwh: 0 },
  ])
})

test('keeps only the latest months', () => {
  const bills = Array.from({ length: 12 }, (_, i) => bill(`2026-${String(i + 1).padStart(2, '0')}-01`, i))
  expect(monthlyUsage(bills, 3).map((entry) => entry.month)).toEqual(['2026-10', '2026-11', '2026-12'])
})

test('niceMax rounds up to a clean number', () => {
  expect([0, 7, 10, 90, 101, 340, 420].map(niceMax)).toEqual([10, 10, 10, 100, 200, 400, 500])
})
