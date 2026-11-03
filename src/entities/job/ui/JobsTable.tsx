import { Link } from 'react-router'
import { routes } from '@/shared/config/routes'
import { formatDateTime } from '@/shared/lib/format'
import { visuallyHidden } from '@/shared/ui/visually-hidden'
import { methodLabel } from '../model/status'
import type { Job } from '../model/types'
import styles from './JobsTable.module.css'
import { StatusBadge } from './StatusBadge'

function JobLinks({ job }: { job: Job }) {
  switch (job.status) {
    case 'success':
      return (
        <>
          <Link to={routes.job(job.id)}>Отчёт</Link> ·{' '}
          <Link to={routes.jobWalk(job.id)}>Карта</Link>
        </>
      )
    case 'fail':
      return <Link to={routes.job(job.id)}>Причина</Link>
    default:
      return <Link to={routes.job(job.id)}>Статус</Link>
  }
}

export function JobsTable({ jobs }: { jobs: Job[] }) {
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Создано</th>
            <th scope="col">Статус</th>
            <th scope="col">Способ построения</th>
            <th scope="col">
              <span className={visuallyHidden}>Действия</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id}>
              <td>
                <code>{job.label ?? job.id}</code>
              </td>
              <td>
                <time dateTime={job.created_at}>{formatDateTime(job.created_at)}</time>
              </td>
              <td>
                <StatusBadge status={job.status} />
              </td>
              <td>{job.status === 'success' ? methodLabel(job.method) : '—'}</td>
              <td>
                <JobLinks job={job} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
