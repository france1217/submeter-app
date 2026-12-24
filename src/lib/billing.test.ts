import { describe, expect, test } from 'vitest'
import { computeBill, computeKwh, rateFromMainBill, splitAmount } from './billing'

const bill = (previous: number, current: number, rate: number) =>
  computeBill({ previous, current, rate })

describe('computeBill', () => {
  test('1250 to 1340 at 13 = 90 kWh, ₱1,170.00', () => {
    expect(bill(1250, 1340, 13)).toEqual({
      ok: true,
      value: { kwhUsed: 90, amountCentavos: 117000 },
    })
  })

  test('decimal readings and rate', () => {
    // 45.7 x 12.3456 = 564.19392
    expect(bill(100.5, 146.2, 12.3456)).toEqual({
      ok: true,
      value: { kwhUsed: 45.7, amountCentavos: 56419 },
    })
  })

  test('subtracts decimals without drift', () => {
    // Plain JavaScript gives 0.09999999999999998 here.
    expect(computeKwh(0.2, 0.3)).toEqual({ ok: true, value: 0.1 })
  })

  test('rounds half a centavo up', () => {
    // 1.005 pesos: Math.round(1.005 * 100) wrongly gives 100.
    expect(bill(0, 1, 1.005)).toMatchObject({ value: { amountCentavos: 101 } })
    expect(bill(0, 1, 1.0049)).toMatchObject({ value: { amountCentavos: 100 } })
  })

  test('zero usage is a valid ₱0 bill', () => {
    expect(bill(1250, 1250, 13)).toEqual({ ok: true, value: { kwhUsed: 0, amountCentavos: 0 } })
  })

  test('stays exact at the largest allowed values', () => {
    // 9,999,999.99 x 999.9999 = 9,999,998,990.0000010 pesos
    expect(bill(0, 9_999_999.99, 999.9999)).toMatchObject({
      value: { amountCentavos: 999_999_899_000 },
    })
  })

  test('blocks a current reading below the previous one', () => {
    expect(bill(1340, 1250, 13)).toEqual({ ok: false, error: 'currentBelowPrevious' })
    expect(bill(100.01, 100, 13)).toEqual({ ok: false, error: 'currentBelowPrevious' })
  })

  test.each([NaN, Infinity, -1, 10_000_000])('rejects reading %s', (value) => {
    expect(bill(value, 1340, 13)).toEqual({ ok: false, error: 'invalidReading' })
    expect(bill(0, value, 13)).toEqual({ ok: false, error: 'invalidReading' })
  })

  test.each([NaN, Infinity, 0, -13, 1000])('rejects rate %s', (rate) => {
    expect(bill(1250, 1340, rate)).toEqual({ ok: false, error: 'invalidRate' })
  })
})

describe('rateFromMainBill', () => {
  test('total / kWh', () => {
    expect(rateFromMainBill(500_000, 400)).toEqual({ ok: true, value: 12.5 })
  })

  test('rounds to 4 decimals', () => {
    // 5000 / 383 = 13.054830...
    expect(rateFromMainBill(500_000, 383)).toEqual({ ok: true, value: 13.0548 })
    // 100 / 150.5 = 0.664451...
    expect(rateFromMainBill(10_000, 150.5)).toEqual({ ok: true, value: 0.6645 })
  })

  test('never divides by zero', () => {
    expect(rateFromMainBill(500_000, 0)).toEqual({ ok: false, error: 'zeroKwh' })
    expect(rateFromMainBill(500_000, 0.001)).toEqual({ ok: false, error: 'zeroKwh' })
  })

  test('rejects invalid input', () => {
    expect(rateFromMainBill(0, 400)).toEqual({ ok: false, error: 'invalidTotal' })
    expect(rateFromMainBill(NaN, 400)).toEqual({ ok: false, error: 'invalidTotal' })
    expect(rateFromMainBill(500_000, -1)).toEqual({ ok: false, error: 'invalidKwh' })
    expect(rateFromMainBill(500_000, NaN)).toEqual({ ok: false, error: 'invalidKwh' })
  })

  test('rejects a result that is not a usable rate', () => {
    expect(rateFromMainBill(500_000, 1)).toEqual({ ok: false, error: 'rateOutOfRange' })
    expect(rateFromMainBill(1, 9_999_999)).toEqual({ ok: false, error: 'rateOutOfRange' })
  })
})

describe('splitAmount', () => {
  test('even split', () => {
    expect(splitAmount(117_000, 3)).toEqual({ ok: true, value: [39_000, 39_000, 39_000] })
  })

  test('gives leftover centavos to the first shares', () => {
    expect(splitAmount(10_000, 3)).toEqual({ ok: true, value: [3334, 3333, 3333] })
  })

  test('shares always add up to the total', () => {
    for (const total of [0, 1, 99, 117_001, 123_457]) {
      for (const people of [1, 2, 3, 7, 11]) {
        const split = splitAmount(total, people)
        expect(split.ok && split.value.reduce((sum, share) => sum + share, 0)).toBe(total)
      }
    }
  })

  test('rejects invalid people and amounts', () => {
    for (const people of [0, -1, 1.5, NaN]) {
      expect(splitAmount(100, people)).toEqual({ ok: false, error: 'invalidPeople' })
    }
    expect(splitAmount(-1, 2)).toEqual({ ok: false, error: 'invalidAmount' })
    expect(splitAmount(10.5, 2)).toEqual({ ok: false, error: 'invalidAmount' })
  })
})
