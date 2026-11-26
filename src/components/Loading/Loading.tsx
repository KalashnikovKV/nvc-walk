import { visuallyHidden } from '@/res'
import styles from './Loading.module.css'

export type LoadingProps = {
  label: string
  /** Placeholder rows in the shape of the list that is coming; the label is then for screen
   *  readers only. Without rows the label is shown as text. */
  rows?: number
}

export function Loading({ label, rows = 0 }: LoadingProps) {
  if (rows === 0) {
    return (
      <p className={styles.loading} role="status" aria-live="polite">
        {label}
      </p>
    )
  }
  return (
    <div className={styles.skeleton}>
      <p className={visuallyHidden} role="status" aria-live="polite">
        {label}
      </p>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className={styles.row} aria-hidden="true">
          <span className={styles.line} />
          <span className={`${styles.line} ${styles.short}`} />
        </div>
      ))}
    </div>
  )
}
