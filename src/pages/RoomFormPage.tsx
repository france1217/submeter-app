import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Notice } from '../components/Notice'
import { NumberField } from '../components/NumberField'
import { Page } from '../components/Page'
import { LoadingState } from '../components/states'
import { TextField } from '../components/TextField'
import { db } from '../db/db'
import { addRoom, setRoomArchived, updateRoom } from '../db/rooms'
import { isDate, toDateText } from '../lib/dates'
import { parsePeople, parseReading } from '../lib/parse'
import { requestPersistentStorage } from '../services/storage'
import { strings } from '../strings'
import type { Room } from '../types'
import { NotFoundPage } from './NotFoundPage'

const text = strings.roomForm

export function AddRoomPage() {
  return (
    <Page title={text.addTitle} back="/">
      <RoomForm />
    </Page>
  )
}

export function EditRoomPage() {
  const { id = '' } = useParams()
  const data = useLiveQuery(async () => {
    const [room, billCount] = await Promise.all([
      db.rooms.get(id),
      db.bills.where('roomId').equals(id).count(),
    ])
    return { room, billCount }
  }, [id])

  if (data && !data.room) {
    return <NotFoundPage title={strings.room.notFoundTitle} body={strings.room.notFoundBody} />
  }
  return (
    <Page title={text.editTitle} back={`/rooms/${id}`}>
      {data?.room ? <RoomForm room={data.room} locked={data.billCount > 0} /> : <LoadingState />}
    </Page>
  )
}

function RoomForm({ room, locked = false }: { room?: Room; locked?: boolean }) {
  const navigate = useNavigate()
  const [today] = useState(() => toDateText(new Date()))
  const [name, setName] = useState(room?.name ?? '')
  const [tenantName, setTenantName] = useState(room?.tenantName ?? '')
  const [occupants, setOccupants] = useState(String(room?.occupants ?? 1))
  const [reading, setReading] = useState(room ? String(room.startingReading) : '')
  const [date, setDate] = useState(room?.startingDate ?? today)
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [confirmArchive, setConfirmArchive] = useState(false)

  const people = parsePeople(occupants)
  const starting = parseReading(reading)
  const dateError = !isDate(date)
    ? strings.dates.invalid
    : date > today
      ? strings.dates.future
      : undefined
  const show = (error?: string) => (submitted ? error : undefined)

  async function run(action: () => Promise<string>) {
    setSaving(true)
    setFailed(false)
    try {
      navigate(await action(), { replace: true })
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!name.trim() || !people.ok || !starting.ok || dateError) return
    const details = {
      name: name.trim(),
      tenantName: tenantName.trim(),
      occupants: people.value,
      startingReading: starting.value,
      startingDate: date,
    }
    void run(async () => {
      if (room) {
        await updateRoom(room.id, details)
        return `/rooms/${room.id}`
      }
      const id = await addRoom(details)
      void requestPersistentStorage()
      return `/rooms/${id}`
    })
  }

  const setArchived = (id: string, archived: boolean) =>
    run(async () => {
      await setRoomArchived(id, archived)
      return archived ? '/' : `/rooms/${id}`
    })

  return (
    <>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Card className="space-y-4">
          <TextField
            label={text.name}
            placeholder={text.namePlaceholder}
            value={name}
            onChange={setName}
            maxLength={40}
            error={show(name.trim() ? undefined : strings.errors.empty)}
          />
          <TextField
            label={text.tenant}
            value={tenantName}
            onChange={setTenantName}
            maxLength={60}
          />
          <NumberField
            whole
            label={text.occupants}
            value={occupants}
            onChange={setOccupants}
            error={show(people.ok ? undefined : strings.errors[people.error])}
          />
        </Card>
        <Card className="space-y-4">
          <NumberField
            label={text.startingReading}
            hint={text.startingReadingHint}
            value={reading}
            onChange={setReading}
            disabled={locked}
            error={show(starting.ok ? undefined : strings.errors[starting.error])}
          />
          <TextField
            type="date"
            label={text.startingDate}
            value={date}
            max={today}
            onChange={setDate}
            disabled={locked}
            error={show(dateError)}
          />
          {locked && <Notice>{text.startingLocked}</Notice>}
        </Card>
        {failed && <Notice tone="error">{strings.common.saveFailed}</Notice>}
        <Button type="submit" disabled={saving}>
          {saving ? strings.common.saving : strings.common.save}
        </Button>
      </form>

      {room &&
        (room.archivedAt ? (
          <Button variant="secondary" disabled={saving} onClick={() => setArchived(room.id, false)}>
            {text.restore}
          </Button>
        ) : (
          <Button variant="dangerOutline" disabled={saving} onClick={() => setConfirmArchive(true)}>
            {text.archive}
          </Button>
        ))}
      {room && confirmArchive && (
        <ConfirmDialog
          title={text.archiveTitle}
          confirmLabel={text.archive}
          busy={saving}
          onConfirm={() => setArchived(room.id, true)}
          onCancel={() => setConfirmArchive(false)}
        >
          {text.archiveBody}
        </ConfirmDialog>
      )}
    </>
  )
}
