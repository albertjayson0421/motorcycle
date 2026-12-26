import { useCallback, useState } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { GarageDoor } from '../components/garage/GarageDoor'
import { Button, ButtonLink } from '../components/ui/Button'
import { Lamp } from '../components/ui/Lamp'
import { navigationFor } from '../features/auth/navigation'
import { useUser } from '../features/auth/useSession'
import { useSignOut } from '../features/auth/useSignIn'
import { ShopProvider } from '../features/shop/ShopProvider'
import { wantsLessMotion } from '../lib/motion'

/** The frame around every page. A page puts its parts straight into the columns of <main>. */
export function AppLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-lamp focus:px-4 focus:py-3 focus:text-on-lamp"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" className="page-columns isolate flex-1 content-start gap-y-8 pt-8 pb-16">
        <ShopProvider>
          <Outlet />
        </ShopProvider>
      </main>
      <footer className="page-columns relative text-sm text-muted">
        <p className="border-t border-line py-6">
          Photos show the same models, not the shop's own motorcycles.{' '}
          <Link to="/credits" className="link">
            Picture credits
          </Link>
        </p>
      </footer>
      <OpeningDoor />
      <ScrollRestoration />
    </div>
  )
}

function Header() {
  const user = useUser()
  const { pathname } = useLocation()
  const { signOut, isSigningOut } = useSignOut()
  const [isMenuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="page-columns relative z-20">
      <div className="flex h-16 items-center justify-between gap-2 sm:gap-6 lg:gap-4 xl:gap-6">
        <Link to="/" onClick={closeMenu} className="flex min-h-11 shrink-0 items-center gap-3 font-bold font-stretch-expanded sm:text-[1.0625rem]">
          <Lamp className="h-1.25 w-6.5" />
          Motorcycle Rental
        </Link>
        <div className="lg:hidden">
          <Button variant="secondary" aria-expanded={isMenuOpen} aria-controls="menu" onClick={() => setMenuOpen(!isMenuOpen)}>
            Menu
          </Button>
        </div>
        {/* On a phone, the menu lies over the page. */}
        <div
          id="menu"
          className={
            `${isMenuOpen ? 'flex' : 'hidden'} absolute inset-x-0 top-full flex-col gap-4 border-b border-line bg-ground px-4 pt-2 pb-5 ` +
            'shadow-panel sm:px-6 lg:static lg:flex lg:min-w-0 lg:grow lg:flex-row lg:items-center lg:justify-between lg:border-0 ' +
            'lg:gap-0 lg:bg-transparent lg:p-0 lg:shadow-none xl:gap-4'
          }
        >
          <nav aria-label="Main" className="flex shrink-0 flex-col lg:flex-row xl:gap-x-2">
            {navigationFor(user).map(({ to, label, covers }) => (
              <Link
                key={to}
                to={to}
                aria-current={covers.test(pathname) ? 'page' : undefined}
                onClick={closeMenu}
                className="relative flex min-h-12 items-center rounded-control px-4 text-[0.9375rem] font-semibold transition hover:bg-raised lg:min-h-11 lg:px-2.5 xl:px-4"
              >
                {label}
                {covers.test(pathname) && (
                  <Lamp className="absolute max-lg:inset-y-3 max-lg:left-0 max-lg:w-0.75 lg:inset-x-2.5 lg:-top-0.5 lg:h-0.75 xl:inset-x-4" />
                )}
              </Link>
            ))}
          </nav>
          {user ? (
            <div className="flex min-w-0 grow items-center justify-between gap-4 border-t border-line pt-4 lg:justify-end lg:border-0 lg:pt-0">
              {/* The header stays on one row, so a very long name is cut off. */}
              <p className="min-w-0 px-4 text-sm/5 lg:px-0 lg:text-right">
                <span className="block truncate font-semibold">{user.name}</span>{' '}
                <span className="block text-muted capitalize">{user.role}</span>
              </p>
              <div className="shrink-0">
                <Button
                  variant="secondary"
                  loading={isSigningOut}
                  onClick={() => {
                    closeMenu()
                    signOut()
                  }}
                >
                  Sign out
                </Button>
              </div>
            </div>
          ) : (
            // In front of the garage door, people are already signing in.
            !doorPages.includes(pathname) && (
              <div className="max-lg:border-t max-lg:border-line max-lg:pt-4">
                <ButtonLink to="/login" onClick={closeMenu}>
                  Sign in
                </ButtonLink>
              </div>
            )
          )}
        </div>
      </div>
    </header>
  )
}

/** The pages in front of the closed garage door. */
const doorPages = ['/login', '/register']

/** When somebody has signed in, the garage door opens over the next page. The page is already there, and works. */
function OpeningDoor() {
  const isAtDoor = doorPages.includes(useLocation().pathname)
  const isSignedIn = useUser() !== null
  const [wasAtDoor, setWasAtDoor] = useState(isAtDoor)
  const [isOpening, setOpening] = useState(false)
  const onOpened = useCallback(() => setOpening(false), [])

  if (isAtDoor !== wasAtDoor) {
    setWasAtDoor(isAtDoor)
    setOpening(!isAtDoor && isSignedIn && !wantsLessMotion())
  }

  return isOpening ? <GarageDoor onOpened={onOpened} className="fixed inset-x-0 top-0 z-10 h-svh" /> : null
}
