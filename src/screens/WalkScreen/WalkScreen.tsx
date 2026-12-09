import { Link, useParams } from 'react-router'
import {
  Alert,
  AlertTone,
  Breadcrumbs,
  buttonClassName,
  ButtonVariant,
  JobGate,
  PageHeader,
  type LoadedJob,
} from '@/components'
import { JobStatus, mapTitle } from '@/data'
import { routes, STAND_SECONDS } from '@/res'
import { useCoarsePointer } from '@/utils'
import { CaptureCompare } from './CaptureCompare'
import { WalkCheck } from './WalkCheck'

/** Walk a ready map with a character, next to the capture photo (US-4.1–4.3). */
export function WalkScreen() {
  const { jobId = '' } = useParams()
  return <JobGate jobId={jobId}>{(loaded) => <Walk {...loaded} />}</JobGate>
}

function Walk({ job }: LoadedJob) {
  const touch = useCoarsePointer()
  const crumbs = [
    { label: 'My maps', to: routes.maps() },
    { label: mapTitle(job), to: routes.map(job.id) },
    { label: 'Walk check' },
  ]
  if (job.status !== JobStatus.Success) {
    return (
      <>
        <Breadcrumbs items={crumbs} />
        <Alert tone={AlertTone.Info}>The walk check opens when the map is ready.</Alert>
        <p>
          <Link className={buttonClassName(ButtonVariant.Secondary)} to={routes.map(job.id)}>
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
        {touch
          ? 'Move with the stick in the corner of the map, jump with the round button, drag the map to look around.'
          : 'Move with W A S D or the arrow keys, jump with Space, drag to look around.'}{' '}
        The character has to stand on the map for {STAND_SECONDS} seconds and walk across it from
        edge to edge.
      </PageHeader>
      <WalkCheck jobId={job.id} capture={<CaptureCompare jobId={job.id} />} />
    </>
  )
}
