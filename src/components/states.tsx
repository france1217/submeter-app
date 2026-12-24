import type { ReactNode } from 'react'
import { strings } from '../strings'
import { Button } from './Button'

interface EmptyProps {
  title: string
  body: string
  action?: ReactNode
  icon?: ReactNode
}

export function EmptyState({ title, body, action, icon }: EmptyProps) {
  return (
    <div className="rounded-2xl border border-line bg-white px-5 py-10 text-center shadow-card">
      {icon && (
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
          {icon}
        </div>
      )}
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-xs text-base text-pretty text-muted">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function LoadingState() {
  return (
    <p role="status" className="py-10 text-center text-lg text-muted">
      {strings.states.loading}
    </p>
  )
}

interface ErrorProps {
  title?: string
  body?: string
  onRetry?: () => void
}

export function ErrorState({
  title = strings.states.errorTitle,
  body = strings.states.errorBody,
  onRetry,
}: ErrorProps) {
  return (
    <div role="alert" className="m-4 rounded-2xl border border-danger bg-white px-5 py-8 text-center">
      <h2 className="text-xl font-bold text-danger">{title}</h2>
      <p className="mt-2 text-base">{body}</p>
      {onRetry && (
        <div className="mt-6">
          <Button onClick={onRetry}>{strings.states.retry}</Button>
        </div>
      )}
    </div>
  )
}
