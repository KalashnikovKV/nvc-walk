import { JOB_STATUS_LABEL, type JobStatus } from '@/data'
import styles from './StatusBadge.module.css'

export type StatusBadgeProps = { status: JobStatus }

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`${styles.badge} ${styles[status]}`}>{JOB_STATUS_LABEL[status]}</span>
}
