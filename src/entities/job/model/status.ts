import type { Job, JobStatus } from './types'

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  queued: 'в очереди',
  running: 'собирается',
  success: 'готово',
  fail: 'отказ',
}

// Способ построения из отчёта сборки — словами для пользователя; неизвестный показывается как есть.
const METHOD_LABEL: Record<string, string> = {
  metric_depth_fusion: 'слияние глубины LiDAR',
}

export const methodLabel = (method: string | null | undefined) =>
  method ? (METHOD_LABEL[method] ?? method) : '—'

export const isJobStatus = (value: string | null): value is JobStatus =>
  value !== null && value in JOB_STATUS_LABEL

export const isInProgress = (job: Pick<Job, 'status'>) =>
  job.status === 'queued' || job.status === 'running'
