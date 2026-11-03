import { useQuery } from '@tanstack/react-query'
import { getJson, type ApiSchemas } from '@/shared/api'

export type Session = ApiSchemas['schemas']['Session']

export const sessionKey = ['session'] as const

export function useSessionQuery() {
  return useQuery({
    queryKey: sessionKey,
    queryFn: ({ signal }) => getJson<Session>('/api/session', signal),
    staleTime: Infinity,
  })
}
