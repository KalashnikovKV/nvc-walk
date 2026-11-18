import { useJob } from '@/data/hooks'
import { routes } from '@/navigation/routes'
import { Breadcrumbs } from '../Breadcrumbs'
import { Loading } from '../Loading'
import { QueryError } from '../QueryError'
import type { JobGateProps } from './JobGate.types'

/**
 * Loads one job for a screen. While it loads the screen says so; after an error the way back
 * to My maps stays at the top and the request can be repeated. The screen draws only a job.
 */
export function JobGate({ jobId, children }: JobGateProps) {
  const job = useJob(jobId)

  if (job.isPending) return <Loading label="Loading the map…" />
  if (job.error) {
    return (
      <>
        <Breadcrumbs items={[{ label: 'My maps', to: routes.maps() }]} />
        <QueryError error={job.error} onRetry={() => void job.refetch()} />
      </>
    )
  }
  return children({
    job: job.data,
    updatedAt: job.dataUpdatedAt,
    refresh: () => void job.refetch(),
  })
}
