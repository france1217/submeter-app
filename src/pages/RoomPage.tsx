import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Pencil, Plus } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { Notice } from '../components/Notice'
import { Page } from '../components/Page'
import { PaidBadge } from '../components/PaidBadge'
import { LoadingState } from '../components/states'
import { UsageChart } from '../components/UsageChart'
import { listRoomBills } from '../db/bills'
import { db } from '../db/db'
import { previousOf } from '../lib/bills'
import { formatDate, formatKwh, formatPeso } from '../lib/format'
import { monthlyUsage } from '../lib/history'
import { strings } from '../strings'
import type { Bill } from '../types'
import { NotFoundPage } from './NotFoundPage'

const text = strings.room

export function RoomPage() {
  const { id = '' } = useParams()
  const data = useLiveQuery(async () => {
    const [room, bills] = await Promise.all([db.rooms.get(id), listRoomBills(id)])
    return room ? { room, bills } : null
  }, [id])

  if (data === null) return <NotFoundPage title={text.notFoundTitle} body={text.notFoundBody} />
  if (!data) {
    return (
      <Page title={strings.appName} back="/">
        <LoadingState />
      </Page>
    )
  }

  const { room, bills } = data
  const last = previousOf(room, bills.at(0))
  return (
    <Page
      title={room.name}
      subtitle={`${room.tenantName || text.vacant} · ${text.occupants(room.occupants)}`}
      back="/"
      action={
        <Link
          to={`/rooms/${id}/edit`}
          className="flex min-h-12 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold active:bg-brand-dark"
        >
          <Pencil size={18} aria-hidden />
          {text.edit}
        </Link>
      }
    >
      {room.archivedAt && <Notice tone="warn">{text.archivedNote}</Notice>}
      <Card>
        <p className="text-sm font-semibold text-muted">{text.lastReading}</p>
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-3xl font-bold tabular-nums">{formatKwh(last.reading)}</p>
          <p className="text-sm text-muted">{formatDate(last.date)}</p>
        </div>
        {!room.archivedAt && (
          <Link to={`/new-reading?room=${id}`} className={`${buttonClass()} mt-4`}>
            <Plus size={20} aria-hidden />
            {text.newReading}
          </Link>
        )}
      </Card>

      {bills.length > 0 && (
        <Card>
          <UsageChart months={monthlyUsage(bills)} />
        </Card>
      )}

      <section>
        <h2 className="mb-2 font-bold">{strings.history.title}</h2>
        {bills.length === 0 ? (
          <Card>
            <p className="py-4 text-center text-muted">{strings.history.empty}</p>
          </Card>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            {bills.map((bill) => (
              <BillItem key={bill.id} bill={bill} />
            ))}
          </ul>
        )}
      </section>
    </Page>
  )
}

function BillItem({ bill }: { bill: Bill }) {
  return (
    <li>
      <Link to={`/bills/${bill.id}`} className="flex items-center gap-2 p-4 active:bg-brand-soft">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{formatDate(bill.readingDate)}</span>
          <span className="block text-sm text-muted">{formatKwh(bill.kwhUsed)}</span>
        </span>
        <span className="flex flex-col items-end gap-1">
          <span className="font-bold tabular-nums">{formatPeso(bill.amountCentavos)}</span>
          <PaidBadge paid={bill.paidAt !== null} />
        </span>
        <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  )
}
