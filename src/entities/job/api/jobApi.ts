import { useQuery } from '@tanstack/react-query'
import { getJson } from '@/shared/api'
import { isInProgress } from '../model/status'
import type { Job, JobStatus, PackageFile } from '../model/types'

const POLL_MS = 3000

export const jobKeys = {
  all: ['jobs'] as const,
  list: (status: JobStatus | null) => ['jobs', 'list', { status }] as const,
  detail: (jobId: string) => ['jobs', 'detail', jobId] as const,
}

export const packageFileUrl = (jobId: string, file: PackageFile) =>
  `/api/jobs/${encodeURIComponent(jobId)}/files/${file}`

/** Jobs of the session, newest first; polls while any of them is still building. */
export function useJobs(status: JobStatus | null) {
  return useQuery({
    queryKey: jobKeys.list(status),
    queryFn: ({ signal }) =>
      getJson<Job[]>(status ? `/api/jobs?status=${status}` : '/api/jobs', signal),
    refetchInterval: (query) => (query.state.data?.some(isInProgress) ? POLL_MS : false),
  })
}

export function useJob(jobId: string) {
  return useQuery({
    queryKey: jobKeys.detail(jobId),
    queryFn: ({ signal }) => getJson<Job>(`/api/jobs/${encodeURIComponent(jobId)}`, signal),
    refetchInterval: (query) =>
      query.state.data && isInProgress(query.state.data) ? POLL_MS : false,
  })
}
