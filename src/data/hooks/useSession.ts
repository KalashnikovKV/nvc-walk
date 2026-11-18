import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import { queryKeys } from '../queryKeys'
import type { Session } from '../types'

/** Who this browser is signed in as: asked once and kept until sign-in or sign-out. */
export function useSessionQuery() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: ({ signal }) => api.session.get(signal),
    staleTime: Infinity,
  })
}

/** The session of a screen behind the session guard, which renders only once it is known. */
export function useSession(): Session {
  const { data } = useSessionQuery()
  if (!data) throw new Error('useSession is used outside the session guard')
  return data
}
