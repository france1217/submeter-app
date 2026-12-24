import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Download, Share2, Trash2, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { BlobImage } from '../components/BlobImage'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Notice } from '../components/Notice'
import { NumberField } from '../components/NumberField'
import { Page } from '../components/Page'
import { PaidBadge } from '../components/PaidBadge'
import { LoadingState } from '../components/states'
import { deleteLatestBill, listRoomBills, setBillPaid, setBillSplit } from '../db/bills'
import { db } from '../db/db'
import { billFileName, billPeriod, billRows, splitRows } from '../lib/billView'
import { formatPeso } from '../lib/format'
import { parsePeople } from '../lib/parse'
import { renderBillImage } from '../services/billImage'
import { downloadFile, shareFile } from '../services/share'
import { strings } from '../strings'
import type { Bill, Photo } from '../types'
import { NotFoundPage } from './NotFoundPage'

const text = strings.bill

export function BillPage() {
  const { id = '' } = useParams()
  const data = useLiveQuery(async () => {
    const bill = await db.bills.get(id)
    if (!bill) return null
    const [room, photo, bills] = await Promise.all([
      db.rooms.get(bill.roomId),
      bill.photoId ? db.photos.get(bill.photoId) : undefined,
      listRoomBills(bill.roomId),
    ])
    return { bill, photo, occupants: room?.occupants ?? 1, isLatest: bills[0]?.id === id }
  }, [id])

  if (data === null) return <NotFoundPage title={text.notFoundTitle} body={text.notFoundBody} />
  if (!data) {
    return (
      <Page title={text.title} back="/">
        <LoadingState />
      </Page>
    )
  }
  return (
    <Page title={data.bill.roomName} subtitle={billPeriod(data.bill)} back={`/rooms/${data.bill.roomId}`}>
      <BillDetails key={id} {...data} />
    </Page>
  )
}

interface DetailsProps {
  bill: Bill
  photo: Photo | undefined
  occupants: number
  isLatest: boolean
}

function BillDetails({ bill, photo, occupants, isLatest }: DetailsProps) {
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const paid = bill.paidAt !== null

  const run = (action: () => Promise<unknown>) => {
    setFailed(false)
    action().catch(() => setFailed(true))
  }

  return (
    <>
      <Card>
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-muted">{bill.tenantName || strings.room.vacant}</p>
          <PaidBadge paid={paid} />
        </div>
        <p className="mt-3 text-sm font-semibold text-muted">{text.total}</p>
        <p className="text-4xl font-bold tracking-tight tabular-nums">
          {formatPeso(bill.amountCentavos)}
        </p>
        <dl className="mt-4">
          {billRows(bill).map(({ label, value, note }) => (
            <div key={label} className="flex justify-between gap-4 border-t border-line py-2.5">
              <dt className="min-w-0">
                {label}
                {note && <span className="block text-sm wrap-anywhere text-muted">{note}</span>}
              </dt>
              <dd className="shrink-0 font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <SplitEditor bill={bill} occupants={occupants} onSave={(n) => run(() => setBillSplit(bill.id, n))} />
      </Card>

      {failed && <Notice tone="error">{strings.common.saveFailed}</Notice>}
      <Button
        variant={paid ? 'secondary' : 'primary'}
        onClick={() => run(() => setBillPaid(bill.id, !paid))}
      >
        {paid ? <Undo2 size={20} aria-hidden /> : <Check size={20} aria-hidden />}
        {paid ? text.markUnpaid : text.markPaid}
      </Button>
      <ShareButtons bill={bill} />

      {bill.photoId && (
        <Card>
          <h2 className="mb-3 text-sm font-semibold">{strings.photo.title}</h2>
          {photo ? (
            <BlobImage
              blob={photo.blob}
              alt={strings.photo.alt}
              className="w-full rounded-xl bg-surface"
            />
          ) : (
            <Notice tone="error">{text.photoMissing}</Notice>
          )}
        </Card>
      )}

      {isLatest ? (
        <Button variant="dangerOutline" onClick={() => setConfirmDelete(true)}>
          <Trash2 size={18} aria-hidden />
          {text.delete}
        </Button>
      ) : (
        <p className="text-center text-sm text-muted">{text.deleteLocked}</p>
      )}
      {confirmDelete && (
        <ConfirmDialog
          danger
          title={text.deleteTitle}
          confirmLabel={text.delete}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() =>
            run(async () => {
              setConfirmDelete(false)
              if (!(await deleteLatestBill(bill.id))) throw new Error('Not the latest bill')
              navigate(`/rooms/${bill.roomId}`, { replace: true })
            })
          }
        >
          {text.deleteBody}
        </ConfirmDialog>
      )}
    </>
  )
}

interface SplitProps {
  bill: Bill
  occupants: number
  onSave: (people: number | null) => void
}

function SplitEditor({ bill, occupants, onSave }: SplitProps) {
  const [peopleText, setPeopleText] = useState(String(bill.splitCount ?? occupants))
  const people = parsePeople(peopleText)

  return (
    <div className="border-t border-line pt-2">
      <label className="flex min-h-12 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={bill.splitCount !== null}
          onChange={(event) => {
            if (event.target.checked && !people.ok) setPeopleText(String(occupants))
            onSave(event.target.checked ? (people.ok ? people.value : occupants) : null)
          }}
          className="size-6 shrink-0 accent-brand"
        />
        {text.split}
      </label>
      {bill.splitCount !== null && (
        <div className="space-y-3 pt-2">
          <NumberField
            whole
            label={text.splitPeople}
            value={peopleText}
            onChange={(value) => {
              setPeopleText(value)
              const next = parsePeople(value)
              if (next.ok) onSave(next.value)
            }}
            error={people.ok ? undefined : strings.errors[people.error]}
          />
          {people.ok &&
            splitRows(bill).map((row) => (
              <p key={row.label} className="flex justify-between gap-3 tabular-nums">
                <span>{row.label}</span>
                <strong>{row.value}</strong>
              </p>
            ))}
        </div>
      )}
    </div>
  )
}

function ShareButtons({ bill }: { bill: Bill }) {
  const [image, setImage] = useState<{ bill: Bill; file: File | null }>()
  const [message, setMessage] = useState<string>()

  // Made ahead of time: phones only open the share menu right after a tap.
  useEffect(() => {
    let current = true
    renderBillImage(bill)
      .then((blob) => new File([blob], billFileName(bill), { type: 'image/png' }))
      .catch(() => null)
      .then((file) => {
        if (current) setImage({ bill, file })
      })
    return () => {
      current = false
    }
  }, [bill])

  const ready = image?.bill === bill
  const file = ready ? image.file : null
  if (ready && !file) return <Notice tone="error">{text.imageFailed}</Notice>

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="secondary"
          disabled={!file}
          onClick={async () => {
            if (!file) return
            const result = await shareFile(file, `${bill.roomName} – ${text.title}`)
            setMessage(result === 'downloaded' ? text.shareFallback : undefined)
          }}
        >
          <Share2 size={20} aria-hidden />
          {text.share}
        </Button>
        <Button
          variant="secondary"
          disabled={!file}
          onClick={() => {
            if (!file) return
            downloadFile(file)
            setMessage(text.downloaded)
          }}
        >
          <Download size={20} aria-hidden />
          {text.download}
        </Button>
      </div>
      {message && (
        <p role="status" className="text-center text-sm text-muted">
          {message}
        </p>
      )}
    </>
  )
}
