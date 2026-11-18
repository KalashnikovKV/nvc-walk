import { JOB_STATUS_LABEL, JOB_STATUSES, type JobStatus } from '@/data'
import type { StatusFilterProps } from './MapsScreen.types'
import styles from './StatusFilter.module.css'

// "All", then the statuses with the same words as the badges.
const OPTIONS: ReadonlyArray<[JobStatus | null, string]> = [
  [null, 'All'],
  ...JOB_STATUSES.map((status): [JobStatus, string] => [status, JOB_STATUS_LABEL[status]]),
]

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <div className={styles.filters} role="group" aria-label="Filter by status">
      {OPTIONS.map(([status, label]) => (
        <button
          key={label}
          type="button"
          className={styles.chip}
          aria-pressed={value === status}
          onClick={() => onChange(status)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
