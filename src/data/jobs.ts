import { formatDateTime } from '@/utils'
import { JobStatus, type Job } from './types'

/** The same words as on the phone: Queued, Building, Ready, Failed. */
export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  [JobStatus.Queued]: 'Queued',
  [JobStatus.Running]: 'Building',
  [JobStatus.Success]: 'Ready',
  [JobStatus.Fail]: 'Failed',
}

/** Every status, in the order the filter of My maps shows them. */
export const JOB_STATUSES: JobStatus[] = Object.values(JobStatus)

// Reconstruction method from the build report, in words; an unknown one is shown as it is.
const METHOD_LABEL: Record<string, string> = {
  metric_depth_fusion: 'LiDAR depth fusion',
}

export const methodLabel = (method: string | null | undefined) =>
  method ? (METHOD_LABEL[method] ?? method) : '—'

/** What the user calls a map: its sample name, or the time it was captured. */
export const mapTitle = (job: Pick<Job, 'label' | 'created_at'>) =>
  job.label ?? `Map of ${formatDateTime(job.created_at)}`

/** A status from the address bar; `toString` and other inherited names are not statuses. */
export const isJobStatus = (value: string | null): value is JobStatus =>
  value !== null && Object.hasOwn(JOB_STATUS_LABEL, value)

export const isInProgress = (job: Pick<Job, 'status'>) =>
  job.status === JobStatus.Queued || job.status === JobStatus.Running
