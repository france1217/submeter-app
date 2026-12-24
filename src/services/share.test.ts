import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { shareFile } from './share'

const file = new File(['x'], 'bill.png', { type: 'image/png' })
const click = vi.fn()

beforeEach(() => {
  click.mockReset()
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(click)
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => {}
})
afterEach(() => vi.restoreAllMocks())

function sharing(canShare: boolean, share: () => Promise<void>) {
  Object.assign(navigator, { canShare: () => canShare, share })
}

test('shares when the phone supports it', async () => {
  sharing(true, async () => {})
  expect(await shareFile(file, 'Bill')).toBe('shared')
  expect(click).not.toHaveBeenCalled()
})

test('downloads when sharing is unsupported or fails', async () => {
  sharing(false, async () => {})
  expect(await shareFile(file, 'Bill')).toBe('downloaded')
  sharing(true, () => Promise.reject(new DOMException('', 'NotAllowedError')))
  expect(await shareFile(file, 'Bill')).toBe('downloaded')
  expect(click).toHaveBeenCalledTimes(2)
})

test('does nothing when the user closes the share menu', async () => {
  sharing(true, () => Promise.reject(new DOMException('', 'AbortError')))
  expect(await shareFile(file, 'Bill')).toBe('cancelled')
  expect(click).not.toHaveBeenCalled()
})
