import { useMutation, useQueryClient } from '@tanstack/react-query'
import { jobKeys, type Job } from '@/entities/job'
import { ApiError, toApiError } from '@/shared/api'

/** XMLHttpRequest because fetch cannot report upload progress for a 100 MB bundle. */
function uploadBundle(file: File, onProgress: (share: number) => void): Promise<Job> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', '/api/jobs')
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total)
    })
    request.addEventListener('error', () =>
      reject(new ApiError(0, 'The connection dropped. Send the capture again.')),
    )
    request.addEventListener('load', () => {
      const response = new Response(request.responseText, { status: request.status })
      if (response.ok) resolve(response.json() as Promise<Job>)
      else void toApiError(response).then(reject)
    })
    const form = new FormData()
    form.append('bundle', file)
    request.send(form)
  })
}

export function useUploadBundle(onProgress: (share: number) => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => uploadBundle(file, onProgress),
    onSuccess: (job) => {
      queryClient.setQueryData(jobKeys.detail(job.id), job)
      return queryClient.invalidateQueries({ queryKey: jobKeys.all })
    },
  })
}
