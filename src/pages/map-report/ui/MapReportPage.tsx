import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  mapTitle,
  MetricGrid,
  methodLabel,
  packageFileUrl,
  StatusBadge,
  useJob,
  type Job,
} from '@/entities/job'
import { routes } from '@/shared/config/routes'
import { formatAgo, formatDateTime } from '@/shared/lib/format'
import { Alert } from '@/shared/ui/alert'
import { Breadcrumbs } from '@/shared/ui/breadcrumbs'
import { Button, buttonClassName } from '@/shared/ui/button'
import { Loading } from '@/shared/ui/loading'
import { PageHeader } from '@/shared/ui/page-header'
import { QueryError } from '@/shared/ui/query-error'
import { GodotGuide } from './GodotGuide'
import styles from './MapReportPage.module.css'

function useSecondsSince(moment: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return Math.max(0, (now - moment) / 1000)
}

function Freshness({ updatedAt, onRefresh }: { updatedAt: number; onRefresh: () => void }) {
  const seconds = useSecondsSince(updatedAt)
  return (
    <p className={styles.freshness}>
      Updated {formatAgo(seconds)} ·{' '}
      <Button variant="secondary" onClick={onRefresh}>
        Refresh
      </Button>
    </p>
  )
}

function Outcome({ job }: { job: Job }) {
  switch (job.status) {
    case 'success':
      return (
        <Alert tone="success">
          Your map is ready. Built by {methodLabel(job.method)}; walk it before you download.
        </Alert>
      )
    case 'fail':
      return (
        <Alert tone="error">
          <strong>The map could not be built.</strong> {job.reason}
        </Alert>
      )
    case 'running':
      return (
        <Alert tone="info">
          Building your map… This usually takes about a minute. The page updates by itself.
        </Alert>
      )
    default:
      return (
        <Alert tone="info">
          Waiting in the queue: the build starts soon. The page updates by itself.
        </Alert>
      )
  }
}

/** One map: how it is doing and what to do next, with the way back at the top. */
export function MapReportPage() {
  const { jobId = '' } = useParams()
  const job = useJob(jobId)
  const crumbs = [{ label: 'My maps', to: routes.maps() }]

  if (job.isPending) return <Loading label="Loading the map…" />
  if (job.error) {
    return (
      <>
        <Breadcrumbs items={crumbs} />
        <QueryError error={job.error} onRetry={() => void job.refetch()} />
      </>
    )
  }

  const data = job.data
  const warnings = data.metrics?.warnings ?? []
  const inProgress = data.status === 'queued' || data.status === 'running'
  return (
    <>
      <Breadcrumbs items={[...crumbs, { label: mapTitle(data) }]} />
      <PageHeader title={mapTitle(data)}>
        Added <time dateTime={data.created_at}>{formatDateTime(data.created_at)}</time> · zone 80 ×
        80 cm · real size from the sensor, not rescaled
      </PageHeader>
      <div className={styles.status}>
        <StatusBadge status={data.status} />
        <Outcome job={data} />
      </div>
      {inProgress && (
        <Freshness updatedAt={job.dataUpdatedAt} onRefresh={() => void job.refetch()} />
      )}
      {data.metrics && <MetricGrid metrics={data.metrics} />}
      {warnings.length > 0 && (
        <ul className={styles.warnings} aria-label="Build warnings">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      <div className={styles.actions}>
        {data.status === 'success' ? (
          <>
            <Link className={buttonClassName('primary')} to={routes.mapWalk(data.id)}>
              Walk the map
            </Link>
            <a
              className={buttonClassName('secondary')}
              href={packageFileUrl(data.id, 'package.zip')}
              download
            >
              Download package (5 files)
            </a>
          </>
        ) : (
          <Link className={buttonClassName('secondary')} to={routes.maps()}>
            Back to my maps
          </Link>
        )}
      </div>
      {data.status === 'success' && <GodotGuide />}
    </>
  )
}
