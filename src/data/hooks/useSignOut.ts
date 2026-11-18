import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import { mutationKeys } from '../queryKeys'

/** Ends this browser's session and forgets everything it loaded; the screen says where to go. */
export function useSignOut() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: mutationKeys.signOut,
    mutationFn: () => api.session.end(),
    onSuccess: () => queryClient.clear(),
  })
}
