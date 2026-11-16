import { Link, useParams } from 'react-router'
import { mapTitle, useJob } from '@/entities/job'
import { CaptureCompare } from '@/features/capture-compare'
import { WalkCheck } from '@/features/walk-check'
import { routes } from '@/shared/config/routes'
import { Alert } from '@/shared/ui/alert'
import { Breadcrumbs } from '@/shared/ui/breadcrumbs'
import { buttonClassName } from '@/shared/ui/button'
import { Loading } from '@/shared/ui/loading'
import { PageHeader } from '@/shared/ui/page-header'
import { QueryError } from '@/shared/ui/query-error'

export function MapWalkPage() {
  const { jobId = '' } = useParams()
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
  const crumbs = [
    { label: 'My maps', to: routes.maps() },
    { label: mapTitle(job.data), to: routes.map(jobId) },
    { label: 'Walk check' },
  ]
  if (job.data.status !== 'success') {
    return (
      <>
        <Breadcrumbs items={crumbs} />
        <Alert tone="info">The walk check opens when the map is ready.</Alert>
        <p>
          <Link className={buttonClassName('secondary')} to={routes.map(jobId)}>
            Back to the map
          </Link>
        </p>
      </>
    )
  }
  return (
    <>
      <Breadcrumbs items={crumbs} />
      <PageHeader title="Walk check">
        Move with W A S D or the arrow keys, drag to look around. The character has to stand on the
        map for 5 seconds and walk across it from edge to edge.
      </PageHeader>
      <WalkCheck jobId={jobId} capture={<CaptureCompare jobId={jobId} />} />
    </>
  )
}
