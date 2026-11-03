import { useSessionQuery, type Session } from '../api/sessionApi'

/** The session of a page behind the session guard, which renders only once it is known. */
export function useSession(): Session {
  const { data } = useSessionQuery()
  if (!data) throw new Error('useSession is used outside the session guard')
  return data
}
