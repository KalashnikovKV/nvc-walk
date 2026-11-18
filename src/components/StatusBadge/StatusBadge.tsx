import { JOB_STATUS_LABEL } from '@/data'
import styles from './StatusBadge.module.css'
import type { StatusBadgeProps } from './StatusBadge.types'

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`${styles.badge} ${styles[status]}`}>{JOB_STATUS_LABEL[status]}</span>
}
