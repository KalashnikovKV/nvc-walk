import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { TERMS_VERSION } from '@/res'
import { api } from '../api'
import { mutationKeys, queryKeys } from '../queryKeys'

/**
 * Sends a capture zip from this computer, with the version of the capture terms the dialog's
 * consent box accepts; the new job is in My maps at once. `progress` is the
 * share sent so far, 0 to 1, and starts again from 0 with every file.
 */
export function useUploadCapture() {
  const queryClient = useQueryClient()
  const [progress, setProgress] = useState(0)
  const upload = useMutation({
    mutationKey: mutationKeys.upload,
    mutationFn: (file: File) => {
      setProgress(0)
      return api.jobs.upload(file, TERMS_VERSION, setProgress)
    },
    onSuccess: (job) => {
      queryClient.setQueryData(queryKeys.job(job.id), job)
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
    },
  })
  return { ...upload, progress }
}
