import type { User } from './useSession'

export type NavigationItem = {
  to: string
  label: string
  /** The addresses that belong to it. Its lamp is on there. */
  covers: RegExp
}

/** The main menu for each role. */
export function navigationFor(user: User | null): NavigationItem[] {
  const motorcycles = { to: '/', label: 'Motorcycles', covers: /^\/($|motorcycles\/)/ }
  const rentals = { to: '/rentals', label: 'Rentals', covers: /^\/rentals(\/\d+)?$/ }
  const desk = { to: '/desk', label: 'Check-out and check-in', covers: /^\/(desk|rentals\/\d+\/check-(out|in))$/ }

  switch (user?.role) {
    case 'admin':
      return [
        { to: '/admin', label: 'Dashboard', covers: /^\/admin$/ },
        { to: '/admin/motorcycles', label: 'Motorcycles', covers: /^\/($|motorcycles\/|admin\/motorcycles)/ },
        rentals,
        { to: '/admin/agents', label: 'Agents', covers: /^\/admin\/agents/ },
        desk,
      ]
    case 'agent':
      return [desk, motorcycles, rentals]
    case 'client':
      return [motorcycles, { ...rentals, label: 'My rentals' }]
    default:
      return [motorcycles]
  }
}

/** Where people land after they sign in. */
export function homeFor(user: User): string {
  return { client: '/', agent: '/desk', admin: '/admin' }[user.role]
}
