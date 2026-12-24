import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { strings } from '../strings'
import { ErrorBoundary } from './ErrorBoundary'

const links = [
  { to: '/', label: strings.nav.rooms },
  { to: '/settings', label: strings.nav.settings },
]

export function Layout() {
  const { pathname } = useLocation()

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      <header className="bg-brand px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3.5 text-white">
        <p className="flex items-center gap-2 text-xl font-bold">
          <svg viewBox="0 0 32 48" className="h-6 w-4 fill-spark" aria-hidden="true">
            <path d="M20 0 0 28h13l-3 20 22-30H18z" />
          </svg>
          {strings.appName}
        </p>
      </header>

      <main className="flex-1 px-4 py-5">
        {/* The key clears a page error when the user moves to another page. */}
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <nav
        aria-label={strings.nav.label}
        className="sticky bottom-0 grid grid-cols-2 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]"
      >
        {links.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-16 items-center justify-center border-t-4 text-base font-semibold ${
                isActive ? 'border-brand text-brand' : 'border-transparent text-muted'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
