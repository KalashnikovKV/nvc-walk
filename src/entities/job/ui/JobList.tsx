import { Link } from 'react-router'
import { routes } from '@/shared/config/routes'
import { formatDateTime } from '@/shared/lib/format'
import { mapTitle } from '../model/status'
import type { Job } from '../model/types'
import styles from './JobList.module.css'
import { StatusBadge } from './StatusBadge'

/**
 * The user's maps. A whole row is one link to the map page, the same for every status, so
 * there is one thing to click; the page then says what to do next.
 */
export function JobList({ jobs }: { jobs: Job[] }) {
  return (
    <ul className={styles.list}>
      {jobs.map((job) => (
        <li key={job.id} className={styles.row}>
          <Link to={routes.map(job.id)} className={styles.link}>
            <span className={styles.title}>{mapTitle(job)}</span>
            <span className={styles.meta}>
              Added <time dateTime={job.created_at}>{formatDateTime(job.created_at)}</time>
            </span>
          </Link>
          <StatusBadge status={job.status} />
          <span className={styles.chevron} aria-hidden="true">
            ›
          </span>
        </li>
      ))}
    </ul>
  )
}
