import { expect, test } from 'vitest'
import { emptyRateDraft, isRateDraft, resolveRate } from './rateDraft'

const preset = (provider: string, rate: number) => ({
  provider,
  rate,
  effectiveMonth: '2026-12',
  sourceUrl: 'https://example.com',
  isSample: true,
})
const presets = [preset('A', 10), preset('B', 12.5)]

test('preset keeps its source, and falls back if the provider is gone', () => {
  const draft = { ...emptyRateDraft, type: 'preset' as const, provider: 'B' }
  expect(resolveRate(draft, presets)).toEqual({
    ok: true,
    value: { rate: 12.5, source: { type: 'preset', ...presetSource('B') } },
  })
  expect(resolveRate({ ...draft, provider: 'gone' }, presets)).toMatchObject({ value: { rate: 10 } })
  expect(resolveRate(draft, [])).toEqual({
    ok: false,
    errors: [{ field: 'preset', reason: 'noPreset' }],
  })
})

function presetSource(provider: string) {
  const { rate: _, ...source } = preset(provider, 0)
  return source
}

test('custom', () => {
  expect(resolveRate({ ...emptyRateDraft, custom: '13' }, [])).toEqual({
    ok: true,
    value: { rate: 13, source: { type: 'custom' } },
  })
  expect(resolveRate(emptyRateDraft, [])).toEqual({
    ok: false,
    errors: [{ field: 'custom', reason: 'empty' }],
  })
})

test('main bill', () => {
  const draft = { ...emptyRateDraft, type: 'mainBill' as const, mainTotal: '5,000', mainKwh: '383' }
  expect(resolveRate(draft, [])).toEqual({
    ok: true,
    value: {
      rate: 13.0548,
      source: { type: 'mainBill', totalCentavos: 500000, totalKwh: 383 },
    },
  })
  expect(resolveRate({ ...draft, mainKwh: '0' }, [])).toEqual({
    ok: false,
    errors: [{ field: 'mainKwh', reason: 'mustBeAboveZero' }],
  })
  expect(resolveRate({ ...draft, mainTotal: '', mainKwh: 'x' }, [])).toMatchObject({
    errors: [{ field: 'mainTotal' }, { field: 'mainKwh' }],
  })
})

test('isRateDraft', () => {
  expect(isRateDraft(emptyRateDraft)).toBe(true)
  expect(isRateDraft({ type: 'custom' })).toBe(false)
  expect(isRateDraft(undefined)).toBe(false)
})
