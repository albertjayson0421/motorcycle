import { Navigate, Outlet, useLocation } from 'react-router'
import { NotFoundPage } from '../../pages/NotFoundPage'
import { signInUrl } from './signInUrl'
import { useUser, type User } from './useSession'

/**
 * Guards a group of pages. This only decides what to show. The API checks every request by itself.
 */
export function RequireUser({ roles }: { roles: readonly User['role'][] }) {
  const user = useUser()
  const location = useLocation()

  if (!user) {
    return <Navigate to={signInUrl(location)} replace />
  }
  return roles.includes(user.role) ? <Outlet /> : <NotFoundPage />
}
