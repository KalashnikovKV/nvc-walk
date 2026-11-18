import type { ReactNode } from 'react'
import type { Job } from '@/data'

/** A loaded job as a screen draws it, with the time it was read and the way to read it again. */
export type LoadedJob = { job: Job; updatedAt: number; refresh: () => void }

export type JobGateProps = {
  jobId: string
  /** Draws the screen once the job is there. */
  children: (loaded: LoadedJob) => ReactNode
}
