import { CirclePlus, House, Settings } from 'lucide-react'
import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { strings } from '../strings'
import { ErrorBoundary } from './ErrorBoundary'
import { UpdateBanner } from './UpdateBanner'

const links = [
  { to: '/', label: strings.nav.rooms, Icon: House },
  { to: '/new-reading', label: strings.nav.newReading, Icon: CirclePlus },
  { to: '/settings', label: strings.nav.settings, Icon: Settings },
]

export function Layout() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-surface sm:shadow-xl">
      <UpdateBanner />
      <div className="flex flex-1 flex-col">
        {/* The key clears a page error when the user moves to another page. */}
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </div>

      <nav
        aria-label={strings.nav.label}
        className="sticky bottom-0 z-10 grid grid-cols-3 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]"
      >
        {links.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                isActive ? 'text-brand' : 'text-muted'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`rounded-full px-4 py-0.5 ${isActive ? 'bg-brand-soft' : ''}`}>
                  <Icon size={22} aria-hidden />
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
