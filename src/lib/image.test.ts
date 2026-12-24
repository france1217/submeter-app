import { expect, test } from 'vitest'
import { fitWithin } from './image'

test('fitWithin shrinks the longer side and never enlarges', () => {
  expect(fitWithin(4000, 3000, 1280)).toEqual({ width: 1280, height: 960 })
  expect(fitWithin(3000, 4000, 1280)).toEqual({ width: 960, height: 1280 })
  expect(fitWithin(800, 600, 1280)).toEqual({ width: 800, height: 600 })
  expect(fitWithin(10000, 1, 1280)).toEqual({ width: 1280, height: 1 })
})
