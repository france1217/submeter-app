import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'
import { ErrorBoundary } from './ErrorBoundary'
import { NumberField } from './NumberField'

function Field({ whole, error }: { whole?: boolean; error?: string }) {
  const [value, setValue] = useState('')
  return <NumberField label="Reading" value={value} onChange={setValue} whole={whole} error={error} />
}

test('NumberField opens the decimal keypad and keeps typed text', async () => {
  render(<Field />)
  const input = screen.getByLabelText('Reading')
  expect(input).toHaveAttribute('inputmode', 'decimal')
  await userEvent.type(input, '1340.5')
  expect(input).toHaveValue('1340.5')
})

test('NumberField uses the whole-number keypad when asked', () => {
  render(<Field whole />)
  expect(screen.getByLabelText('Reading')).toHaveAttribute('inputmode', 'numeric')
})

test('NumberField links its error to the input', () => {
  render(<Field error="Mali ang number" />)
  const input = screen.getByLabelText('Reading')
  expect(input).toBeInvalid()
  expect(input).toHaveAccessibleDescription('Mali ang number')
})

test('ErrorBoundary shows a message and can retry', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  let broken = true
  function Page() {
    if (broken) throw new Error('boom')
    return <p>Ayos na</p>
  }
  render(
    <ErrorBoundary>
      <Page />
    </ErrorBoundary>,
  )
  expect(screen.getByRole('alert')).toHaveTextContent('May problema')
  broken = false
  await userEvent.click(screen.getByRole('button', { name: 'Subukan ulit' }))
  expect(screen.getByText('Ayos na')).toBeInTheDocument()
  log.mockRestore()
})
