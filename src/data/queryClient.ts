import { MutationCache, QueryCache, QueryClient, type QueryKey } from '@tanstack/react-query'
import { logger } from '@/utils'
import { ApiError } from './api'
import { queryKeys } from './queryKeys'

const UNAUTHORIZED = 401

const isUnauthorized = (error: unknown) =>
  error instanceof ApiError && error.status === UNAUTHORIZED

const isSessionQuery = (key: QueryKey | undefined) => key?.[0] === queryKeys.session[0]

/**
 * React Query for the whole client, with one policy for every failed request:
 * - 401 means the session is over (the phone disconnected this computer, or it expired). The
 *   session is asked for again, and the session guard takes the browser to sign-in;
 * - any other failure is logged with the request it came from; the screen shows its message.
 */
export function createQueryClient(): QueryClient {
  const onError = (error: unknown, key: QueryKey | undefined) => {
    if (isUnauthorized(error)) {
      // The session query itself answers 401 on the sign-in page: nothing more to do there.
      if (!isSessionQuery(key)) void client.resetQueries({ queryKey: queryKeys.session })
      return
    }
    logger.error(`Request ${JSON.stringify(key ?? 'without a key')} failed`, error)
  }

  const client = new QueryClient({
    queryCache: new QueryCache({ onError: (error, query) => onError(error, query.queryKey) }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) =>
        onError(error, mutation.options.mutationKey),
    }),
    defaultOptions: {
      queries: {
        // 4xx answers are final (no session, foreign job); retry only network errors and 5xx.
        retry: (failureCount, error) =>
          !(error instanceof ApiError && error.status >= 400 && error.status < 500) &&
          failureCount < 2,
        refetchOnWindowFocus: false,
      },
    },
  })
  return client
}
