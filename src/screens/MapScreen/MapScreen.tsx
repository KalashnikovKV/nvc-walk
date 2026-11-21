import { Link, useParams } from 'react-router'
import {
  Breadcrumbs,
  buttonClassName,
  ButtonVariant,
  JobGate,
  PageHeader,
  StatusBadge,
  type LoadedJob,
} from '@/components'
import { api, isInProgress, JobStatus, mapTitle, PackageFile, type JobMetrics } from '@/data'
import { routes } from '@/res'
import { formatDateTime } from '@/utils'
import { Freshness } from './Freshness'
import { GodotGuide } from './GodotGuide'
import { JobOutcome } from './JobOutcome'
import styles from './MapScreen.module.css'
import { MetricGrid } from './MetricGrid'

/** One map: how it is doing and what to do next, with the way back at the top. */
export function MapScreen() {
  const { jobId = '' } = useParams()
  return <JobGate jobId={jobId}>{(loaded) => <MapReport {...loaded} />}</JobGate>
}

/** The measured zone in centimetres: 80 × 80 cm. */
const formatZoneCm = ([width, depth]: JobMetrics['zone_m']) =>
  `${Math.round(width * 100)} × ${Math.round(depth * 100)} cm`

function MapReport({ job, updatedAt, refresh }: LoadedJob) {
  const warnings = job.metrics?.warnings ?? []
  const ready = job.status === JobStatus.Success
  const zone = job.metrics && formatZoneCm(job.metrics.zone_m)
  return (
    <>
      <Breadcrumbs items={[{ label: 'My maps', to: routes.maps() }, { label: mapTitle(job) }]} />
      <PageHeader title={mapTitle(job)}>
        Added <time dateTime={job.created_at}>{formatDateTime(job.created_at)}</time>
        {zone && ` · zone ${zone}`} · real size from the sensor, not rescaled
      </PageHeader>
      <div className={styles.status}>
        <StatusBadge status={job.status} />
        <JobOutcome job={job} />
      </div>
      {isInProgress(job) && <Freshness updatedAt={updatedAt} onRefresh={refresh} />}
      {job.metrics && <MetricGrid metrics={job.metrics} />}
      {warnings.length > 0 && (
        <ul className={styles.warnings} aria-label="Build warnings">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      <div className={styles.actions}>
        {ready ? (
          <>
            <Link className={buttonClassName(ButtonVariant.Primary)} to={routes.mapWalk(job.id)}>
              Walk the map
            </Link>
            <a
              className={buttonClassName(ButtonVariant.Secondary)}
              href={api.jobs.fileUrl(job.id, PackageFile.Package)}
              download
            >
              Download package (5 files)
            </a>
          </>
        ) : (
          <Link className={buttonClassName(ButtonVariant.Secondary)} to={routes.maps()}>
            Back to my maps
          </Link>
        )}
      </div>
      {ready && <GodotGuide />}
    </>
  )
}
