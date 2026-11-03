import { useSearchParams } from 'react-router'
import { isJobStatus, type JobStatus } from '@/entities/job'

/** The status filter lives in `?status=`, so a filtered list can be bookmarked and shared. */
export function useStatusFilter() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('status')
  const status: JobStatus | null = isJobStatus(raw) ? raw : null
  const setStatus = (next: JobStatus | null) => setParams(next ? { status: next } : {})
  return [status, setStatus] as const
}
