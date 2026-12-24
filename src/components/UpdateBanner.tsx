import { useRegisterSW } from 'virtual:pwa-register/react'
import { strings } from '../strings'

export function UpdateBanner() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 bg-warn-soft px-4 py-2 text-sm font-medium text-warn"
    >
      {strings.update.message}
      <button
        type="button"
        className="min-h-11 px-2 font-bold underline"
        onClick={() => void updateServiceWorker(true)}
      >
        {strings.update.action}
      </button>
    </div>
  )
}
