import { addMonths, monthOf } from './dates'

export interface MonthUsage {
  /** 'YYYY-MM' */
  month: string
  /** null = no reading that month, which is different from using 0 kWh. */
  kwh: number | null
}

/**
 * Adds up kWh per month of the reading date, oldest first, ending at the latest
 * reading. Months without a reading are kept so gaps show in the chart.
 */
export function monthlyUsage(
  bills: readonly { readingDate: string; kwhUsed: number }[],
  maxMonths = 12,
): MonthUsage[] {
  if (bills.length === 0) return []

  // Totals are in hundredths of a kWh to avoid decimal drift.
  const totals = new Map<string, number>()
  for (const { readingDate, kwhUsed } of bills) {
    const month = monthOf(readingDate)
    totals.set(month, (totals.get(month) ?? 0) + Math.round(kwhUsed * 100))
  }

  const months = [...totals.keys()].sort()
  const first = months[0]
  const result: MonthUsage[] = []
  let month = months[months.length - 1]
  while (month >= first && result.length < maxMonths) {
    const total = totals.get(month)
    result.unshift({ month, kwh: total === undefined ? null : total / 100 })
    month = addMonths(month, -1)
  }
  return result
}

/** A round axis top at or above the value, so gridline labels are easy to read. */
export function niceMax(value: number): number {
  if (value <= 0) return 10
  const power = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 4, 5, 10].find((entry) => value <= entry * power) ?? 10
  return step * power
}
