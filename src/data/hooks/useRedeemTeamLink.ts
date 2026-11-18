import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import { mutationKeys, queryKeys } from '../queryKeys'

/** Trades a one-time team link for a session of this browser. */
export function useRedeemTeamLink() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: mutationKeys.redeemTeamLink,
    mutationFn: (token: string) => api.session.redeemTeamLink(token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.session }),
  })
}
