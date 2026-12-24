import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { db } from '../db/db'
import { loadRates } from './rates'

const rate = {
  provider: 'SAMPLE',
  rate: 10,
  effectiveMonth: '2026-12',
  sourceUrl: 'https://example.com',
  isSample: true,
}

beforeEach(() => db.settings.clear())
afterEach(() => vi.unstubAllGlobals())

const online = (body: unknown) => vi.stubGlobal('fetch', async () => Response.json(body))
const offline = () => vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('offline')))

test('uses the saved copy when offline or when the file breaks', async () => {
  online({ rates: [rate] })
  expect(await loadRates()).toEqual({ rates: [rate], fromCache: false })
  offline()
  expect(await loadRates()).toEqual({ rates: [rate], fromCache: true })
  online({ rates: 'broken' })
  expect(await loadRates()).toEqual({ rates: [rate], fromCache: true })
})

test('returns null when offline with no saved copy', async () => {
  offline()
  expect(await loadRates()).toBeNull()
})
