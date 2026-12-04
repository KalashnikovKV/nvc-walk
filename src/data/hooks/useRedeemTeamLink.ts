import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import { mutationKeys } from '../queryKeys'

/** Trades a one-time team link for a session of this browser. */
export function useRedeemTeamLink() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: mutationKeys.redeemTeamLink,
    mutationFn: (token: string) => api.session.redeemTeamLink(token),
    // Another identity from now on: nothing of the previous session (its maps, its samples)
    // may stay on screen until a refetch replaces it.
    onSuccess: () => queryClient.resetQueries(),
  })
}
