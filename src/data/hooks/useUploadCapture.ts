import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import { mutationKeys, queryKeys } from '../queryKeys'

/** Sends a capture zip from this computer; the new job is in My maps at once. */
export function useUploadCapture(onProgress: (share: number) => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: mutationKeys.upload,
    mutationFn: (file: File) => api.jobs.upload(file, onProgress),
    onSuccess: (job) => {
      queryClient.setQueryData(queryKeys.job(job.id), job)
      return queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
    },
  })
}
