import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { deleteJson } from '@/shared/api'
import { routes } from '@/shared/config/routes'

/** Ends this browser's session and forgets everything it loaded. */
export function useSignOut() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: () => deleteJson('/api/session'),
    onSuccess: () => {
      queryClient.clear()
      navigate(routes.login(), { replace: true })
    },
  })
}
