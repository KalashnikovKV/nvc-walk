import type { JobStatus } from '@/entities/job'
import styles from './StatusFilter.module.css'

const OPTIONS: ReadonlyArray<[JobStatus | null, string]> = [
  [null, 'All'],
  ['queued', 'Queued'],
  ['running', 'Building'],
  ['success', 'Ready'],
  ['fail', 'Failed'],
]

type Props = { value: JobStatus | null; onChange: (status: JobStatus | null) => void }

export function StatusFilter({ value, onChange }: Props) {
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
