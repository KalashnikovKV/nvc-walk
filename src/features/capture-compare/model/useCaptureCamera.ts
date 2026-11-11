import { useQuery } from '@tanstack/react-query'
import { packageFileUrl } from '@/entities/job'
import { parseCaptureCamera, type CaptureCamera } from './captureCamera'

/** frame.json of the job, or null for builds made before the service wrote it. */
export function useCaptureCamera(jobId: string) {
  return useQuery({
    queryKey: ['jobs', 'detail', jobId, 'frame.json'],
    queryFn: async ({ signal }): Promise<CaptureCamera | null> => {
      const response = await fetch(packageFileUrl(jobId, 'frame.json'), { signal })
      if (!response.ok) return null
      return parseCaptureCamera(await response.json().catch(() => null))
    },
    staleTime: Infinity,
  })
}
