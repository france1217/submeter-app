import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../components/Button'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { Notice } from '../components/Notice'
import { NumberField } from '../components/NumberField'
import { Page } from '../components/Page'
import { PhotoPicker } from '../components/PhotoPicker'
import { RatePicker } from '../components/RatePicker'
import { SelectField } from '../components/SelectField'
import { EmptyState, LoadingState } from '../components/states'
import { TextField } from '../components/TextField'
import { addBill, listRoomBills } from '../db/bills'
import { listRooms } from '../db/rooms'
import { getRateDraft } from '../db/settings'
import { computeBill, computeKwh } from '../lib/billing'
import { checkReadingDate, previousOf } from '../lib/bills'
import { toDateText } from '../lib/dates'
import { formatDate, formatKwh, formatPeso, formatRate, formatReading } from '../lib/format'
import { parseReading } from '../lib/parse'
import { resolveRate, type RateDraft } from '../lib/rateDraft'
import { loadRates, type LoadedRates } from '../services/rates'
import { strings } from '../strings'
import type { Photo, Room } from '../types'

const text = strings.newReading

export function NewReadingPage() {
  const [params, setParams] = useSearchParams()
  const rooms = useLiveQuery(async () => (await listRooms()).filter((room) => !room.archivedAt))
  const savedDraft = useLiveQuery(getRateDraft)
  const [editedDraft, setDraft] = useState<RateDraft>()
  const [loaded, setLoaded] = useState<LoadedRates | null>()

  const fetchRates = () => loadRates().catch(() => null).then(setLoaded)
  useEffect(() => {
    void fetchRates()
  }, [])

  const draft = editedDraft ?? savedDraft
  if (!rooms || !draft) {
    return (
      <Page title={text.title}>
        <LoadingState />
      </Page>
    )
  }
  if (rooms.length === 0) {
    return (
      <Page title={text.title}>
        <EmptyState
          title={strings.rooms.emptyTitle}
          body={text.noRooms}
          action={
            <Link to="/rooms/new" className={buttonClass()}>
              {strings.rooms.add}
            </Link>
          }
        />
      </Page>
    )
  }

  const chosen = params.get('room')
  const room = rooms.length === 1 ? rooms[0] : rooms.find((entry) => entry.id === chosen)
  return (
    <Page title={text.title}>
      <Card>
        <SelectField
          label={text.room}
          value={room?.id ?? ''}
          onChange={(id) => setParams({ room: id }, { replace: true })}
        >
          {!room && <option value="">{text.chooseRoom}</option>}
          {rooms.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.tenantName ? `${entry.name} – ${entry.tenantName}` : entry.name}
            </option>
          ))}
        </SelectField>
      </Card>
      {room && (
        <ReadingForm
          key={room.id}
          {...{ room, draft, loaded }}
          onDraft={setDraft}
          onRetryRates={() => {
            setLoaded(undefined)
            void fetchRates()
          }}
        />
      )}
    </Page>
  )
}

interface FormProps {
  room: Room
  draft: RateDraft
  onDraft: (draft: RateDraft) => void
  loaded: LoadedRates | null | undefined
  onRetryRates: () => void
}

function ReadingForm({ room, draft, onDraft, loaded, onRetryRates }: FormProps) {
  const navigate = useNavigate()
  const form = useRef<HTMLFormElement>(null)
  const [today] = useState(() => toDateText(new Date()))
  const [date, setDate] = useState(today)
  const [currentText, setCurrentText] = useState('')
  const [currentLeft, setCurrentLeft] = useState(false)
  const [meterReset, setMeterReset] = useState(false)
  const [manualText, setManualText] = useState('0')
  const [photo, setPhoto] = useState<Omit<Photo, 'id'> | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const bills = useLiveQuery(() => listRoomBills(room.id), [room.id])

  // After a blocked save, take the user to the first field that needs fixing.
  useEffect(() => {
    if (attempts > 0) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [attempts])

  if (!bills) return <LoadingState />

  const last = previousOf(room, bills.at(0))
  const submitted = attempts > 0
  const current = parseReading(currentText)
  const manual = parseReading(manualText)
  const previous = meterReset ? (manual.ok ? manual.value : null) : last.reading
  const rate = resolveRate(draft, loaded?.rates ?? [])
  const kwh = current.ok && previous !== null ? computeKwh(previous, current.value) : null
  const bill =
    current.ok && previous !== null && rate.ok
      ? computeBill({ previous, current: current.value, rate: rate.value.rate })
      : null
  const dateError = checkReadingDate(date, last.date, today)
  const belowPrevious = kwh?.ok === false && kwh.error === 'currentBelowPrevious'
  const showBelow = belowPrevious && (currentLeft || submitted)

  let currentError: string | undefined
  if (!current.ok) {
    if (submitted || current.error !== 'empty') currentError = strings.errors[current.error]
  } else if (showBelow && previous !== null) {
    currentError = text.belowPrevious(formatReading(current.value), formatReading(previous))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setFailed(false)
    if (!current.ok || !rate.ok || !bill?.ok || dateError || photoBusy) {
      setAttempts(attempts + 1)
      return
    }
    setSaving(true)
    try {
      const id = await addBill(
        {
          roomId: room.id,
          readingDate: date,
          currentReading: current.value,
          manualPrevious: meterReset ? previous : null,
          rate: rate.value,
          rateDraft: draft,
          photo,
        },
        today,
      )
      navigate(`/bills/${id}`, { replace: true })
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <form ref={form} onSubmit={submit} noValidate className="space-y-4">
      <Card className="space-y-4">
        <TextField
          type="date"
          label={text.date}
          value={date}
          min={last.date}
          max={today}
          onChange={setDate}
          error={
            dateError === 'beforePrevious'
              ? text.dateBeforePrevious(formatDate(last.date))
              : dateError
                ? strings.dates[dateError]
                : undefined
          }
        />
        {meterReset ? (
          <NumberField
            label={text.manualPrevious}
            hint={text.manualPreviousHint}
            value={manualText}
            onChange={setManualText}
            error={manual.ok ? undefined : strings.errors[manual.error]}
          />
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3">
            <div>
              <p className="text-sm font-semibold">{text.previous}</p>
              <p className="text-sm text-muted">{formatDate(last.date)}</p>
            </div>
            <p className="text-2xl font-semibold tabular-nums">{formatReading(last.reading)}</p>
          </div>
        )}
        <NumberField
          label={text.current}
          value={currentText}
          onChange={setCurrentText}
          onBlur={() => setCurrentLeft(true)}
          error={currentError}
        />
        {showBelow && !meterReset && (
          <Button variant="secondary" onClick={() => setMeterReset(true)}>
            {text.meterReset}
          </Button>
        )}
        {(!showBelow || meterReset) && (
          <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base">
            <input
              type="checkbox"
              checked={meterReset}
              onChange={(event) => setMeterReset(event.target.checked)}
              className="size-6 shrink-0 accent-brand"
            />
            {text.meterReset}
          </label>
        )}
        {meterReset && <Notice>{text.meterResetNote}</Notice>}
      </Card>

      <Card>
        <RatePicker
          draft={draft}
          onChange={onDraft}
          loaded={loaded}
          onRetry={onRetryRates}
          today={today}
          showErrors={submitted}
        />
      </Card>

      <Card>
        <h2 className="text-sm font-semibold">{strings.photo.title}</h2>
        <p className="mb-3 text-sm text-muted">{strings.photo.hint}</p>
        <PhotoPicker photo={photo} onChange={setPhoto} busy={photoBusy} onBusy={setPhotoBusy} />
      </Card>

      <section
        aria-label={text.computation}
        aria-live="polite"
        className="rounded-2xl bg-brand p-4 text-white shadow-card"
      >
        <h2 className="text-sm font-semibold text-white/80">{text.computation}</h2>
        <dl className="mt-2 space-y-1.5 text-base tabular-nums">
          <div className="flex justify-between gap-3">
            <dt className="text-white/80">
              {current.ok && previous !== null
                ? `${formatReading(current.value)} − ${formatReading(previous)}`
                : text.formulaKwh}
            </dt>
            <dd className="font-semibold">{kwh?.ok ? formatKwh(kwh.value) : '—'}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-white/80">{text.rateRow}</dt>
            <dd className="font-semibold">
              {rate.ok ? `× ${formatRate(rate.value.rate)}` : '—'}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-t border-white/20 pt-2.5">
            <dt className="font-semibold">{text.total}</dt>
            <dd className="text-3xl font-bold">
              {bill?.ok ? formatPeso(bill.value.amountCentavos) : '—'}
            </dd>
          </div>
        </dl>
      </section>

      {failed && <Notice tone="error">{strings.common.saveFailed}</Notice>}
      <Button type="submit" disabled={saving || photoBusy}>
        {saving ? strings.common.saving : text.save}
      </Button>
    </form>
  )
}
