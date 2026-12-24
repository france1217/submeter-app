import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, DoorOpen, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonClass } from '../components/buttonClass'
import { Page } from '../components/Page'
import { EmptyState, LoadingState } from '../components/states'
import { listRooms } from '../db/rooms'
import { formatKwh } from '../lib/format'
import { strings } from '../strings'
import type { Room } from '../types'

const text = strings.rooms

export function RoomsPage() {
  const rooms = useLiveQuery(listRooms)
  return <Page title={text.title}>{rooms ? <RoomList rooms={rooms} /> : <LoadingState />}</Page>
}

function RoomList({ rooms }: { rooms: Room[] }) {
  const active = rooms.filter((room) => !room.archivedAt)
  const archived = rooms.filter((room) => room.archivedAt)
  const addLink = (
    <Link to="/rooms/new" className={buttonClass()}>
      <Plus size={20} aria-hidden />
      {text.add}
    </Link>
  )

  if (rooms.length === 0) {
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
      {active.length === 0 && <p className="text-muted">{text.allArchived}</p>}
      <ul className="space-y-3">
        {active.map((room) => (
          <RoomCard key={room.id} room={room} />
        ))}
      </ul>
      {addLink}
      {archived.length > 0 && (
        <details>
          <summary className="min-h-12 cursor-pointer py-3 font-semibold text-muted">
            {text.archived(archived.length)}
          </summary>
          <ul className="space-y-3">
            {archived.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

function RoomCard({ room }: { room: Room }) {
  return (
    <li>
      <Link
        to={`/rooms/${room.id}`}
        className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-card active:bg-brand-soft"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-bold">{room.name}</span>
          <span className="block truncate text-sm text-muted">
            {room.tenantName || strings.room.vacant}
          </span>
          <span className="mt-1 block text-sm text-muted">
            {text.lastReading}: {formatKwh(room.startingReading)}
          </span>
        </span>
        <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  )
}
