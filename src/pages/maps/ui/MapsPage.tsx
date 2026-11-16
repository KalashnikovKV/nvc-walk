import { JobList, useJobs } from '@/entities/job'
import { useSession } from '@/entities/session'
import { AddCaptureDialog } from '@/features/add-capture'
import { StatusFilter, useStatusFilter } from '@/features/filter-jobs'
import { SampleCaptures } from '@/features/sample-captures'
import { Loading } from '@/shared/ui/loading'
import { PageHeader } from '@/shared/ui/page-header'
import { QueryError } from '@/shared/ui/query-error'
import styles from './MapsPage.module.css'

/** The start page after sign-in: every map of this phone (or reviewer) and how it is doing. */
export function MapsPage() {
  const session = useSession()
  const [status, setStatus] = useStatusFilter()
  const jobs = useJobs(status)
  const reviewer = session.kind === 'guest'

  return (
    <>
      <div className={styles.head}>
        <PageHeader title="My maps">
          {reviewer
            ? 'Pick a sample capture below. Its map appears here and updates by itself.'
            : 'Maps of the places you captured with the NVC Maps app. A building map updates by itself.'}
        </PageHeader>
        {session.kind === 'device' && <AddCaptureDialog />}
      </div>
      {reviewer && <SampleCaptures />}
      {(jobs.data?.length ?? 0) > 0 || status ? (
        <StatusFilter value={status} onChange={setStatus} />
      ) : null}
      {jobs.isPending && <Loading label="Loading your maps…" />}
      {jobs.error && <QueryError error={jobs.error} onRetry={() => void jobs.refetch()} />}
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
