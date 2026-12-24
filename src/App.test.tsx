import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import App from './App'

beforeEach(() => {
  window.location.hash = '#/'
})

test('opens on the empty rooms page', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Mga Kwarto' })).toBeInTheDocument()
  expect(screen.getByText('Wala pang kwarto')).toBeInTheDocument()
})

test('moves between pages with the bottom menu', async () => {
  render(<App />)
  await userEvent.click(screen.getByRole('link', { name: 'Settings' }))
  expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Mga Kwarto' }))
  expect(screen.getByRole('heading', { name: 'Mga Kwarto' })).toBeInTheDocument()
})

test('an unknown link shows a way back', async () => {
  window.location.hash = '#/wala-ito'
  render(<App />)
  await userEvent.click(screen.getByRole('button', { name: 'Bumalik sa Mga Kwarto' }))
  expect(screen.getByRole('heading', { name: 'Mga Kwarto' })).toBeInTheDocument()
})
