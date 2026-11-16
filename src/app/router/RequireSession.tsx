import { Navigate, Outlet } from 'react-router'
import { useSessionQuery } from '@/entities/session'
import { ApiError } from '@/shared/api'
import { routes } from '@/shared/config/routes'
import { Loading } from '@/shared/ui/loading'
import { QueryError } from '@/shared/ui/query-error'

const UNAUTHORIZED = 401

export function RequireSession() {
  const session = useSessionQuery()
  if (session.isPending) return <Loading label="Checking your sign-in…" />
  if (session.error instanceof ApiError && session.error.status === UNAUTHORIZED) {
    return <Navigate to={routes.login()} replace />
  }
  if (session.error) return <QueryError error={session.error} />
  return <Outlet />
}
