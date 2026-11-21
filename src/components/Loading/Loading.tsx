import styles from './Loading.module.css'

export type LoadingProps = { label: string }

export function Loading({ label }: LoadingProps) {
  return (
    <p className={styles.loading} role="status" aria-live="polite">
      {label}
    </p>
  )
}
