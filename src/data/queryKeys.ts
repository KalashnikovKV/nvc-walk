import { PackageFile, type JobStatus } from './types'

/** React Query keys in one place, so a change knows exactly what to refetch. */
export const queryKeys = {
  session: ['session'] as const,
  /** Every list of jobs, whatever its filter. */
  jobs: ['jobs', 'list'] as const,
  jobList: (status: JobStatus | null) => ['jobs', 'list', { status }] as const,
  job: (jobId: string) => ['jobs', 'detail', jobId] as const,
  captureCamera: (jobId: string) => ['jobs', 'detail', jobId, PackageFile.CaptureCamera] as const,
  samples: ['samples'] as const,
}

/** Mutation keys: a failed action is logged under its name. None starts like a query key. */
export const mutationKeys = {
  upload: ['uploadCapture'] as const,
  buildSample: ['buildSample'] as const,
  redeemTeamLink: ['redeemTeamLink'] as const,
  signOut: ['signOut'] as const,
}
