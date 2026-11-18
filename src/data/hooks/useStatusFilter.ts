import { useSearchParams } from 'react-router'
import { isJobStatus } from '../jobs'
import type { JobStatus } from '../types'

/** The status filter lives in `?status=`, so a filtered list can be bookmarked and shared. */
export function useStatusFilter() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('status')
  const status: JobStatus | null = isJobStatus(raw) ? raw : null
  const setStatus = (next: JobStatus | null) => setParams(next ? { status: next } : {})
  return [status, setStatus] as const
}
