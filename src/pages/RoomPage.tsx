import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Card } from '../components/Card'
import { Notice } from '../components/Notice'
import { Page } from '../components/Page'
import { LoadingState } from '../components/states'
import { db } from '../db/db'
import { formatDate, formatKwh } from '../lib/format'
import { strings } from '../strings'
import { NotFoundPage } from './NotFoundPage'

const text = strings.room

export function RoomPage() {
  const { id = '' } = useParams()
  const room = useLiveQuery(async () => (await db.rooms.get(id)) ?? null, [id])

  if (room === null) return <NotFoundPage title={text.notFoundTitle} body={text.notFoundBody} />
  if (!room) {
    return (
      <Page title={strings.appName} back="/">
        <LoadingState />
      </Page>
    )
  }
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
        <p className="text-sm text-muted">{text.lastReading}</p>
        <p className="text-3xl font-bold tabular-nums">{formatKwh(room.startingReading)}</p>
        <p className="text-sm text-muted">{formatDate(room.startingDate)}</p>
      </Card>
    </Page>
  )
}
