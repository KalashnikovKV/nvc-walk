import { formatDateTime } from '@/shared/lib/format'
import type { Job, JobStatus } from './types'

/** The same words as on the phone: Queued, Building, Ready, Failed. */
export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  queued: 'Queued',
  running: 'Building',
  success: 'Ready',
  fail: 'Failed',
}

// Reconstruction method from the build report, in words; an unknown one is shown as it is.
const METHOD_LABEL: Record<string, string> = {
  metric_depth_fusion: 'LiDAR depth fusion',
}

export const methodLabel = (method: string | null | undefined) =>
  method ? (METHOD_LABEL[method] ?? method) : '—'

/** What the user calls a map: its sample name, or the time it was captured. */
export const mapTitle = (job: Pick<Job, 'label' | 'created_at'>) =>
  job.label ?? `Map of ${formatDateTime(job.created_at)}`

export const isJobStatus = (value: string | null): value is JobStatus =>
  value !== null && value in JOB_STATUS_LABEL

export const isInProgress = (job: Pick<Job, 'status'>) =>
  job.status === 'queued' || job.status === 'running'
