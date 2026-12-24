import type { Bill } from '../types'

export const sampleBill: Bill = {
  id: 'bill1',
  roomId: 'room1',
  roomName: 'Room 1',
  tenantName: 'Ana',
  previousDate: '2026-11-24',
  readingDate: '2026-12-24',
  previousReading: 1250,
  currentReading: 1340,
  meterReset: false,
  kwhUsed: 90,
  rate: 13,
  rateSource: { type: 'custom' },
  amountCentavos: 117000,
  splitCount: null,
  photoId: null,
  paidAt: null,
  createdAt: '2026-12-24T00:00:00.000Z',
}
