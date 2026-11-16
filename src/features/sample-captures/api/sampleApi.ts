import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { jobKeys, type Job } from '@/entities/job'
import { getJson, postJson, type ApiSchemas } from '@/shared/api'

export type SampleCapture = ApiSchemas['schemas']['SampleCapture']

const samplesKey = ['samples'] as const

/** Captures recorded with the phone app that a reviewer can build without a phone. */
export function useSamples() {
  return useQuery({
    queryKey: samplesKey,
    queryFn: ({ signal }) => getJson<SampleCapture[]>('/api/samples', signal),
  })
}

export function useBuildSample() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (sampleId: number) => postJson<Job>(`/api/samples/${sampleId}/build`),
    onSuccess: (job) => {
      queryClient.setQueryData(jobKeys.detail(job.id), job)
      void queryClient.invalidateQueries({ queryKey: samplesKey })
      return queryClient.invalidateQueries({ queryKey: jobKeys.all })
    },
  })
}
