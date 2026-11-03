import type { JobStatus } from '@/entities/job'
import styles from './StatusFilter.module.css'

const OPTIONS: ReadonlyArray<[JobStatus | null, string]> = [
  [null, 'Все'],
  ['queued', 'В очереди'],
  ['running', 'Собирается'],
  ['success', 'Готово'],
  ['fail', 'Отказ'],
]

type Props = { value: JobStatus | null; onChange: (status: JobStatus | null) => void }

export function StatusFilter({ value, onChange }: Props) {
  return (
    <div className={styles.filters} role="group" aria-label="Фильтр по статусу">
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
