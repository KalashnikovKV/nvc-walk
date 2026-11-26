import { Loading, PageHeader, QueryError } from '@/components'
import { SessionKind } from '@/data'
import { useJobs, useSession } from '@/data/hooks'
import { AddCaptureDialog } from './AddCaptureDialog'
import { JobList } from './JobList'
import styles from './MapsScreen.module.css'
import { SampleCaptures } from './SampleCaptures'
import { StatusFilter } from './StatusFilter'
import { useStatusFilter } from './useStatusFilter'

/** The start screen after sign-in: every map of this phone (or reviewer) and how it is doing. */
export function MapsScreen() {
  const session = useSession()
  const [status, setStatus] = useStatusFilter()
  const jobs = useJobs(status)
  const reviewer = session.kind === SessionKind.Guest

  return (
    <>
      <div className={styles.head}>
        <PageHeader title="My maps">
          {reviewer
            ? 'Pick a sample capture below. Its map appears here and updates by itself.'
            : 'Maps of the places you captured with the NVC Maps app. A building map updates by itself.'}
        </PageHeader>
        {session.can_upload && <AddCaptureDialog />}
      </div>
      {reviewer && <SampleCaptures />}
      {(jobs.data?.length ?? 0) > 0 || status ? (
        <StatusFilter value={status} onChange={setStatus} />
      ) : null}
      {jobs.isPending && <Loading label="Loading your maps…" rows={3} />}
      {jobs.error && <QueryError error={jobs.error} onRetry={() => jobs.refetch()} />}
      {jobs.data?.length === 0 && (
        <p className={styles.empty}>
          {status
            ? 'No maps with this status.'
            : reviewer
              ? 'No maps yet: build one from a sample capture above.'
              : 'No maps yet. Scan a place with the NVC Maps app on your iPhone; the map appears here.'}
        </p>
      )}
      {jobs.data && jobs.data.length > 0 && <JobList jobs={jobs.data} />}
    </>
  )
}
