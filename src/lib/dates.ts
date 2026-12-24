/** Dates are 'YYYY-MM-DD' and months 'YYYY-MM' text, so time zones never shift them. */

const pad = (value: number) => String(value).padStart(2, '0')

/** The date on the user's own clock, not UTC. */
export const toDateText = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const monthOf = (date: string) => date.slice(0, 7)

export const isMonth = (text: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(text)

export function isDate(text: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  if (!match || !isMonth(monthOf(text))) return false
  const daysInMonth = new Date(Date.UTC(Number(match[1]), Number(match[2]), 0)).getUTCDate()
  const day = Number(match[3])
  return day >= 1 && day <= daysInMonth
}

/** Moves a month forward or back: addMonths('2026-12', 1) = '2027-01'. */
export function addMonths(month: string, count: number): string {
  const total = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + count
  return `${String(Math.floor(total / 12)).padStart(4, '0')}-${pad((total % 12) + 1)}`
}
