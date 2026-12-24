import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import App from './App'
import { db } from './db/db'

const user = userEvent.setup()

beforeEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()))
  window.location.hash = '#/'
})

async function addRoom(name = 'Room 1', reading = '1250') {
  await user.click(await screen.findByRole('link', { name: 'Magdagdag ng kwarto' }))
  await user.type(screen.getByLabelText('Pangalan ng kwarto'), name)
  await user.type(screen.getByLabelText('Pangalan ng tenant'), 'Ana')
  await user.type(screen.getByLabelText('Panimulang reading (kWh)'), reading)
  await user.click(screen.getByRole('button', { name: 'I-save' }))
  await screen.findByRole('heading', { name })
}

test('starts empty, and an unknown link shows a way back', async () => {
  window.location.hash = '#/wala-ito'
  render(<App />)
  await user.click(screen.getByRole('link', { name: 'Bumalik sa mga kwarto' }))
  expect(await screen.findByText('Wala pang kwarto')).toBeInTheDocument()
})

test('adds a room, and explains missing fields', async () => {
  render(<App />)
  await user.click(await screen.findByRole('link', { name: 'Magdagdag ng kwarto' }))
  await user.click(screen.getByRole('button', { name: 'I-save' }))
  expect(screen.getAllByText('Kailangan itong lagyan.')).toHaveLength(2)
  await user.type(screen.getByLabelText('Pangalan ng kwarto'), 'Room 1')
  await user.type(screen.getByLabelText('Panimulang reading (kWh)'), '1250')
  await user.click(screen.getByRole('button', { name: 'I-save' }))
  expect(await screen.findByText('1,250 kWh')).toBeInTheDocument()
})

test('archives and restores a room', async () => {
  render(<App />)
  await addRoom()
  await user.click(screen.getByRole('link', { name: 'I-edit' }))
  await user.click(await screen.findByRole('button', { name: 'I-archive ang kwarto' }))
  const buttons = screen.getAllByRole('button', { name: 'I-archive ang kwarto' })
  await user.click(buttons[buttons.length - 1])
  expect(await screen.findByText('Naka-archive (1)')).toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: /Room 1/ }))
  await user.click(await screen.findByRole('link', { name: 'I-edit' }))
  await user.click(await screen.findByRole('button', { name: 'Ibalik ang kwarto' }))
  await screen.findByRole('heading', { name: 'Room 1' })
  expect(screen.queryByText(/Naka-archive/)).not.toBeInTheDocument()
})

test('computes live, saves the bill and marks it paid', async () => {
  render(<App />)
  await addRoom()
  await user.click(screen.getAllByRole('link', { name: 'Bagong reading' })[0])
  await user.type(await screen.findByLabelText('Kasalukuyang reading (kWh)'), '1340')
  await user.type(screen.getByLabelText('Rate (₱ per kWh)'), '13')
  expect(screen.getByText('90 kWh')).toBeInTheDocument()
  expect(screen.getByText('₱1,170.00')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'I-save ang bill' }))
  await user.click(await screen.findByRole('button', { name: 'Markahan na bayad na' }))
  expect(await screen.findByText('Bayad na')).toBeInTheDocument()
  expect(await db.bills.toArray()).toMatchObject([{ kwhUsed: 90, amountCentavos: 117000 }])
})

test('blocks a lower reading and offers the meter reset option', async () => {
  render(<App />)
  await addRoom()
  await user.click(screen.getAllByRole('link', { name: 'Bagong reading' })[0])
  await user.type(await screen.findByLabelText('Rate (₱ per kWh)'), '13')
  await user.type(screen.getByLabelText('Kasalukuyang reading (kWh)'), '40')
  await user.click(screen.getByRole('button', { name: 'I-save ang bill' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Mas mababa ang 40')
  expect(await db.bills.count()).toBe(0)

  await user.click(screen.getByRole('button', { name: 'Pinalitan o na-reset ang metro' }))
  await user.click(screen.getByRole('button', { name: 'I-save ang bill' }))
  await screen.findByText('Bagong metro')
  expect(await db.bills.toArray()).toMatchObject([
    { meterReset: true, previousReading: 0, amountCentavos: 52000 },
  ])
})
