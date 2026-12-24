import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, DoorOpen, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonClass } from '../components/buttonClass'
import { Notice } from '../components/Notice'
import { Page } from '../components/Page'
import { PaidBadge } from '../components/PaidBadge'
import { EmptyState, LoadingState } from '../components/states'
import { db } from '../db/db'
import { listRooms } from '../db/rooms'
import { getLastBackup } from '../db/settings'
import { backupStatus } from '../lib/backup'
import { newestFirst, previousOf, unpaidTotal } from '../lib/bills'
import { formatKwh, formatPeso } from '../lib/format'
import { strings } from '../strings'
import type { Bill, Room } from '../types'

const text = strings.rooms

interface RoomSummary {
  room: Room
  latest: Bill | undefined
}

async function loadHome() {
  const [rooms, bills, lastBackup] = await Promise.all([
    listRooms(),
    db.bills.toArray(),
    getLastBackup(),
  ])
  const latest = new Map<string, Bill>()
  for (const bill of newestFirst(bills)) {
    if (!latest.has(bill.roomId)) latest.set(bill.roomId, bill)
  }
  return {
    summaries: rooms.map((room): RoomSummary => ({ room, latest: latest.get(room.id) })),
    billCount: bills.length,
    unpaid: unpaidTotal(bills),
    backup: backupStatus(bills.length, lastBackup, Date.now()),
  }
}
type HomeData = Awaited<ReturnType<typeof loadHome>>

export function RoomsPage() {
  const data = useLiveQuery(loadHome)
  return <Page title={text.title}>{data ? <Home {...data} /> : <LoadingState />}</Page>
}

function Home({ summaries, billCount, unpaid, backup }: HomeData) {
  const active = summaries.filter(({ room }) => !room.archivedAt)
  const archived = summaries.filter(({ room }) => room.archivedAt)
  const addLink = (
    <Link to="/rooms/new" className={buttonClass()}>
      <Plus size={20} aria-hidden />
      {text.add}
    </Link>
  )

  if (summaries.length === 0) {
    return (
      <EmptyState
        icon={<DoorOpen size={28} aria-hidden />}
        title={text.emptyTitle}
        body={text.emptyBody}
        action={addLink}
      />
    )
  }
  return (
    <>
      {billCount > 0 && (
        <section className="rounded-2xl bg-brand p-4 text-white shadow-card">
          <p className="text-sm font-semibold text-white/80">{text.unpaidTotal}</p>
          <p className="text-3xl font-bold tabular-nums">{formatPeso(unpaid.centavos)}</p>
          <p className="text-sm text-white/80">
            {unpaid.count > 0 ? text.unpaidCount(unpaid.count) : text.allPaid}
          </p>
        </section>
      )}
      {backup !== 'ok' && (
        <Notice tone="warn">
          {strings.backupReminder[backup]}{' '}
          <Link to="/settings" className="inline-block py-1 font-bold underline">
            {strings.backupReminder.action}
          </Link>
        </Notice>
      )}
      {active.length === 0 && <p className="text-muted">{text.allArchived}</p>}
      <ul className="space-y-3">
        {active.map((summary) => (
          <RoomCard key={summary.room.id} {...summary} />
        ))}
      </ul>
      {addLink}
      {archived.length > 0 && (
        <details>
          <summary className="min-h-12 cursor-pointer py-3 font-semibold text-muted">
            {text.archived(archived.length)}
          </summary>
          <ul className="space-y-3">
            {archived.map((summary) => (
              <RoomCard key={summary.room.id} {...summary} />
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

function RoomCard({ room, latest }: RoomSummary) {
  return (
    <li>
      <Link
        to={`/rooms/${room.id}`}
        className="block rounded-2xl border border-line bg-white p-4 shadow-card active:bg-brand-soft"
      >
        <span className="flex items-center justify-between gap-2">
          <span className="min-w-0 text-lg leading-snug font-bold wrap-anywhere">{room.name}</span>
          <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
        </span>
        <span className="block truncate text-sm text-muted">
          {room.tenantName || strings.room.vacant}
        </span>
        <span className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3">
          <span className="text-sm text-muted">
            {text.lastReading}
            <span className="block text-base font-semibold text-ink tabular-nums">
              {formatKwh(previousOf(room, latest).reading)}
            </span>
          </span>
          {latest ? (
            <span className="flex flex-col items-end gap-1">
              <PaidBadge paid={latest.paidAt !== null} />
              <span className="text-lg leading-tight font-bold tabular-nums">
                {formatPeso(latest.amountCentavos)}
              </span>
            </span>
          ) : (
            <span className="text-sm text-muted">{text.noBill}</span>
          )}
        </span>
      </Link>
    </li>
  )
}
