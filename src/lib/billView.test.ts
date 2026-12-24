import { expect, test } from 'vitest'
import { sampleBill } from '../test/sampleBill'
import { billFileName, billPeriod, billRows, describeRate, splitRows } from './billView'

test('billRows and billPeriod', () => {
  expect(billRows(sampleBill).map((row) => row.value)).toEqual(['1,250', '1,340', '90 kWh', '₱13.00'])
  expect(billPeriod(sampleBill)).toBe('Nov 24, 2026 – Dec 24, 2026')
  expect(billRows({ ...sampleBill, meterReset: true })[0].note).toBe('Bagong metro')
})

test('describeRate labels sample rates and shows the main bill math', () => {
  const preset = {
    type: 'preset' as const,
    provider: 'A',
    effectiveMonth: '2026-12',
    sourceUrl: '',
    isSample: true,
  }
  expect(describeRate(preset)).toBe('A, December 2026 (SAMPLE rate)')
  expect(describeRate({ ...preset, isSample: false })).toBe('A, December 2026')
  expect(describeRate({ type: 'mainBill', totalCentavos: 500000, totalKwh: 383 })).toBe(
    'Main bill: ₱5,000.00 ÷ 383 kWh',
  )
})

test('splitRows groups equal shares', () => {
  expect(splitRows({ amountCentavos: 117000, splitCount: null })).toEqual([])
  expect(splitRows({ amountCentavos: 117000, splitCount: 3 })).toEqual([
    { label: '3 tao', value: '₱390.00 bawat isa' },
  ])
  expect(splitRows({ amountCentavos: 10000, splitCount: 3 })).toEqual([
    { label: '1 tao', value: '₱33.34' },
    { label: '2 tao', value: '₱33.33 bawat isa' },
  ])
})

test('billFileName is safe for any room name', () => {
  expect(billFileName(sampleBill)).toBe('submeter-room-1-2026-12-24.png')
  expect(billFileName({ ...sampleBill, roomName: 'Niño / 2F' })).toBe('submeter-nino-2f-2026-12-24.png')
  expect(billFileName({ ...sampleBill, roomName: '🏠' })).toBe('submeter-bill-2026-12-24.png')
})
