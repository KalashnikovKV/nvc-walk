import { Navigate, Outlet } from 'react-router'
import { Loading, QueryError } from '@/components'
import { ApiError } from '@/data'
import { useSessionQuery } from '@/data/hooks'
import { routes } from './routes'

const UNAUTHORIZED = 401

/** Screens behind it need a session: without one the browser goes to sign-in. */
export function RequireSession() {
  const session = useSessionQuery()
  if (session.isPending) return <Loading label="Checking your sign-in…" />
  if (session.error instanceof ApiError && session.error.status === UNAUTHORIZED) {
    return <Navigate to={routes.login()} replace />
  }
  if (session.error) return <QueryError error={session.error} />
  return <Outlet />
}
