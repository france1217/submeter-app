export interface Room {
  id: string
  name: string
  tenantName: string
  occupants: number
  startingReading: number
  /** 'YYYY-MM-DD', the "from" date of the first bill. */
  startingDate: string
  archivedAt: string | null
  createdAt: string
}

export type RateSource =
  | {
      type: 'preset'
      provider: string
      effectiveMonth: string
      sourceUrl: string
      isSample: boolean
    }
  | { type: 'custom' }
  | { type: 'mainBill'; totalCentavos: number; totalKwh: number }

/** One reading and its bill. Names and the rate are copies, so old bills never change. */
export interface Bill {
  id: string
  roomId: string
  roomName: string
  tenantName: string
  previousDate: string
  readingDate: string
  previousReading: number
  currentReading: number
  /** True when the meter was replaced or reset and the previous reading was typed. */
  meterReset: boolean
  kwhUsed: number
  rate: number
  rateSource: RateSource
  amountCentavos: number
  /** null = not split */
  splitCount: number | null
  photoId: string | null
  /** null = unpaid */
  paidAt: string | null
  createdAt: string
}

export interface Photo {
  id: string
  blob: Blob
  width: number
  height: number
}

export interface Setting {
  key: string
  value: unknown
}
