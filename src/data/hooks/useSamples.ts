import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import { mutationKeys, queryKeys } from '../queryKeys'

/** Captures recorded with the phone app that a reviewer can build without a phone. */
export function useSamples() {
  return useQuery({
    queryKey: queryKeys.samples,
    queryFn: ({ signal }) => api.samples.list(signal),
  })
}

/** Builds a sample in the reviewer's workspace; the job is in My maps at once. */
export function useBuildSample() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: mutationKeys.buildSample,
    mutationFn: (sampleId: number) => api.samples.build(sampleId),
    onSuccess: (job) => {
      queryClient.setQueryData(queryKeys.job(job.id), job)
      void queryClient.invalidateQueries({ queryKey: queryKeys.samples })
      return queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
    },
  })
}
