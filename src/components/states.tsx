import type { ReactNode } from 'react'
import { strings } from '../strings'
import { Button } from './Button'

interface EmptyProps {
  title: string
  body: string
  action?: ReactNode
}

export function EmptyState({ title, body, action }: EmptyProps) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line px-5 py-10 text-center">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mt-2 text-base text-muted">{body}</p>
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
    <div role="alert" className="rounded-2xl border-2 border-danger bg-white px-5 py-8 text-center">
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
