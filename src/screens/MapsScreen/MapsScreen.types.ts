import type { BundleCheck, Job, JobStatus } from '@/data'

export type JobListProps = { jobs: Job[] }

export type StatusFilterProps = {
  value: JobStatus | null
  onChange: (status: JobStatus | null) => void
}

export type BundleDropzoneProps = {
  file: File | null
  disabled?: boolean
  onFile: (file: File) => void
}

export type PartsChecklistProps = { check: BundleCheck }
