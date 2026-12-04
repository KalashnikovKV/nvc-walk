import type { ReactNode } from 'react'
import type { Job } from '@/data'
import { useJob } from '@/data/hooks'
import { routes } from '@/res'
import { Breadcrumbs } from '../Breadcrumbs/Breadcrumbs'
import { Loading } from '../Loading/Loading'
import { QueryError } from '../QueryError/QueryError'

/** A loaded job as a screen draws it, with the time it was read and the way to read it again. */
export type LoadedJob = { job: Job; updatedAt: number; refresh: () => Promise<unknown> }

export type JobGateProps = {
  jobId: string
  /** Draws the screen once the job is there. */
  children: (loaded: LoadedJob) => ReactNode
}

/**
 * Loads one job for a screen. While it loads the screen says so; after an error the way back
 * to My maps stays at the top and the request can be repeated. The screen draws only a job.
 */
export function JobGate({ jobId, children }: JobGateProps) {
  const job = useJob(jobId)

  if (job.isPending) return <Loading label="Loading the map…" />
  // A failed background refresh keeps the screen that is already drawn (a walk in progress
  // included); the error screen is only for a job that could not be read at all.
  if (job.error && !job.data) {
    return (
      <>
        <Breadcrumbs items={[{ label: 'My maps', to: routes.maps() }]} />
        <QueryError error={job.error} onRetry={() => job.refetch()} />
      </>
    )
  }
  return children({
    job: job.data,
    updatedAt: job.dataUpdatedAt,
    refresh: () => job.refetch(),
  })
}
