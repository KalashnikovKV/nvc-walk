import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import { queryKeys } from '../queryKeys'
import { parseCaptureCamera } from './captureCamera'

/** The camera of the job's capture photo, or null for builds made before the service wrote it. */
export function useCaptureCamera(jobId: string) {
  return useQuery({
    queryKey: queryKeys.captureCamera(jobId),
    queryFn: async ({ signal }) => parseCaptureCamera(await api.jobs.captureFrame(jobId, signal)),
    staleTime: Infinity,
  })
}
