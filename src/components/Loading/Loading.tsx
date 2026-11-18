import styles from './Loading.module.css'
import type { LoadingProps } from './Loading.types'

export function Loading({ label }: LoadingProps) {
  return (
    <p className={styles.loading} role="status" aria-live="polite">
      {label}
    </p>
  )
}
