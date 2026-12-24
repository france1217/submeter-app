import { RATE_DECIMALS, READING_DECIMALS } from './billing'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const number = (value: number, minDecimals: number, maxDecimals: number) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  })

/** 117000 centavos -> "₱1,170.00" */
export const formatPeso = (centavos: number) => `₱${number(centavos / 100, 2, 2)}`

/** 13 -> "₱13.00", 13.0548 -> "₱13.0548" */
export const formatRate = (rate: number) => `₱${number(rate, 2, RATE_DECIMALS)}`

/** 1340.5 -> "1,340.5" */
export const formatReading = (reading: number) => number(reading, 0, READING_DECIMALS)

/** 90 -> "90 kWh" */
export const formatKwh = (kwh: number) => `${formatReading(kwh)} kWh`

/** "2026-12" -> "December 2026" */
export const formatMonth = (month: string) =>
  `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`

/** "2026-12-24" -> "Dec 24, 2026" */
export const formatDate = (date: string) =>
  `${MONTHS[Number(date.slice(5, 7)) - 1].slice(0, 3)} ${Number(date.slice(8, 10))}, ${date.slice(0, 4)}`
