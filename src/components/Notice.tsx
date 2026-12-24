import { CircleAlert, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

const tones = {
  info: { box: 'bg-brand-soft text-brand', Icon: Info },
  warn: { box: 'bg-warn-soft text-warn', Icon: TriangleAlert },
  error: { box: 'bg-danger-soft text-danger', Icon: CircleAlert },
}

interface Props {
  tone?: keyof typeof tones
  children: ReactNode
}

export function Notice({ tone = 'info', children }: Props) {
  const { box, Icon } = tones[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={`flex gap-2.5 rounded-xl px-3.5 py-3 text-sm leading-snug font-medium ${box}`}
    >
      <Icon size={18} className="mt-px shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 wrap-anywhere">{children}</div>
    </div>
  )
}
