import { JOB_STATUS_LABEL } from '../model/status'
import type { JobStatus } from '../model/types'
import styles from './StatusBadge.module.css'

export function StatusBadge({ status }: { status: JobStatus }) {
  return <span className={`${styles.badge} ${styles[status]}`}>{JOB_STATUS_LABEL[status]}</span>
}
