import { CircleCheck, Clock } from 'lucide-react'
import { strings } from '../strings'

export function PaidBadge({ paid }: { paid: boolean }) {
  const Icon = paid ? CircleCheck : Clock
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
        paid ? 'bg-good-soft text-good' : 'bg-warn-soft text-warn'
      }`}
    >
      <Icon size={14} aria-hidden />
      {paid ? strings.bill.paid : strings.bill.unpaid}
    </span>
  )
}
