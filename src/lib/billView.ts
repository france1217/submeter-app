import type { Bill, RateSource } from '../types'
import { splitAmount } from './billing'
import { formatDate, formatKwh, formatMonth, formatPeso, formatRate, formatReading } from './format'

export interface BillRow {
  label: string
  value: string
  /** Small text under the label. */
  note?: string
}

export function describeRate(source: RateSource): string {
  if (source.type === 'custom') return 'Custom rate'
  if (source.type === 'mainBill') {
    return `Main bill: ${formatPeso(source.totalCentavos)} ÷ ${formatKwh(source.totalKwh)}`
  }
  const label = `${source.provider}, ${formatMonth(source.effectiveMonth)}`
  return source.isSample ? `${label} (SAMPLE rate)` : label
}

/** The bill's details, shared by the screen and the PNG so they always match. */
export function billRows(bill: Bill): BillRow[] {
  return [
    {
      label: 'Nakaraang reading',
      value: formatReading(bill.previousReading),
      note: bill.meterReset ? 'Bagong metro' : formatDate(bill.previousDate),
    },
    {
      label: 'Kasalukuyang reading',
      value: formatReading(bill.currentReading),
      note: formatDate(bill.readingDate),
    },
    { label: 'Nagamit', value: formatKwh(bill.kwhUsed) },
    { label: 'Rate per kWh', value: formatRate(bill.rate), note: describeRate(bill.rateSource) },
  ]
}

export const billPeriod = (bill: Pick<Bill, 'previousDate' | 'readingDate'>) =>
  `${formatDate(bill.previousDate)} – ${formatDate(bill.readingDate)}`

/** ₱100 for 3 people: "1 tao" pays ₱33.34 and "2 tao" pay ₱33.33 each. */
export function splitRows(bill: Pick<Bill, 'amountCentavos' | 'splitCount'>): BillRow[] {
  if (bill.splitCount === null) return []
  const split = splitAmount(bill.amountCentavos, bill.splitCount)
  if (!split.ok) return []
  const counts = new Map<number, number>()
  for (const share of split.value) counts.set(share, (counts.get(share) ?? 0) + 1)
  return [...counts].map(([share, people]) => ({
    label: `${people} tao`,
    value: people === 1 ? formatPeso(share) : `${formatPeso(share)} bawat isa`,
  }))
}

/** Example: "submeter-room-1-2026-12-24.png" */
export function billFileName(bill: Pick<Bill, 'roomName' | 'readingDate'>): string {
  const room = bill.roomName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `submeter-${room || 'bill'}-${bill.readingDate}.png`
}
