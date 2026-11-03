import { useMutation, useQueryClient } from '@tanstack/react-query'
import { sessionKey } from '@/entities/session'
import { postJson } from '@/shared/api'

export function useRedeemLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (token: string) => postJson<void>('/api/auth/redeem', { token }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sessionKey }),
  })
}
