import { useQuery } from '@tanstack/react-query'
import { JOB_POLL_MS } from '@/res'
import { api } from '../api'
import { isInProgress } from '../jobs'
import { queryKeys } from '../queryKeys'
import type { JobStatus } from '../types'

/** Jobs of the session, newest first; asks again while any of them is still building. */
export function useJobs(status: JobStatus | null) {
  return useQuery({
    queryKey: queryKeys.jobList(status),
    queryFn: ({ signal }) => api.jobs.list(status, signal),
    refetchInterval: (query) => (query.state.data?.some(isInProgress) ? JOB_POLL_MS : false),
  })
}

/** One job; asks again while it is still building. */
export function useJob(jobId: string) {
  return useQuery({
    queryKey: queryKeys.job(jobId),
    queryFn: ({ signal }) => api.jobs.get(jobId, signal),
    refetchInterval: (query) =>
      query.state.data && isInProgress(query.state.data) ? JOB_POLL_MS : false,
  })
}
