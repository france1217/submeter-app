import type { Bill, Room } from '../types'
import { isDate } from './dates'

/** Newest first. Two readings on one day keep the order they were saved in. */
export const newestFirst = <T extends Pick<Bill, 'readingDate' | 'createdAt'>>(
  bills: readonly T[],
): T[] =>
  [...bills].sort(
    (a, b) =>
      b.readingDate.localeCompare(a.readingDate) || b.createdAt.localeCompare(a.createdAt),
  )

/** Where the next reading starts: the last bill, or the room's starting reading. */
export function previousOf(
  room: Pick<Room, 'startingReading' | 'startingDate'>,
  latest: Pick<Bill, 'currentReading' | 'readingDate'> | undefined,
): { reading: number; date: string } {
  return latest
    ? { reading: latest.currentReading, date: latest.readingDate }
    : { reading: room.startingReading, date: room.startingDate }
}

export type DateError = 'invalid' | 'future' | 'beforePrevious'

export function checkReadingDate(
  date: string,
  previousDate: string,
  today: string,
): DateError | null {
  if (!isDate(date)) return 'invalid'
  if (date > today) return 'future'
  if (date < previousDate) return 'beforePrevious'
  return null
}

export function unpaidTotal(bills: readonly Pick<Bill, 'paidAt' | 'amountCentavos'>[]) {
  const unpaid = bills.filter((bill) => !bill.paidAt)
  return {
    count: unpaid.length,
    centavos: unpaid.reduce((sum, bill) => sum + bill.amountCentavos, 0),
  }
}
