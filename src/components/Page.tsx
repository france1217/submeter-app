import { ChevronLeft, Zap } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { strings } from '../strings'

interface Props {
  title: string
  subtitle?: string
  /** Where the back arrow goes. Main pages leave it out and show the app name. */
  back?: string
  action?: ReactNode
  children: ReactNode
}

export function Page({ title, subtitle, back, action, children }: Props) {
  return (
    <>
      <header className="sticky top-0 z-10 bg-brand pt-[env(safe-area-inset-top)] text-white">
        <div className="flex min-h-16 items-center gap-2 px-4 py-2">
          {back ? (
            <Link
              to={back}
              aria-label={strings.nav.back}
              className="-ml-3 grid size-12 shrink-0 place-items-center rounded-full active:bg-brand-dark"
            >
              <ChevronLeft size={26} aria-hidden />
            </Link>
          ) : (
            <span className="mr-1 grid size-9 shrink-0 place-items-center rounded-lg bg-white/10">
              <Zap size={20} className="fill-spark text-spark" aria-hidden />
            </span>
          )}
          <div className="min-w-0 flex-1">
            {!back && (
              <p className="text-xs font-medium text-white/75">{strings.appName}</p>
            )}
            <h1 className="truncate text-xl leading-tight font-bold">{title}</h1>
            {subtitle && <p className="truncate text-sm text-white/80">{subtitle}</p>}
          </div>
          {action}
        </div>
      </header>
      <main className="flex-1 space-y-4 px-4 pt-4 pb-8">{children}</main>
    </>
  )
}
