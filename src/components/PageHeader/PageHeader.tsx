import styles from './PageHeader.module.css'
import type { PageHeaderProps } from './PageHeader.types'

export function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      {children && <p className={styles.description}>{children}</p>}
    </header>
  )
}
