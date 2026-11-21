import type { ReactNode } from 'react'
import styles from './PageHeader.module.css'

export type PageHeaderProps = { title: ReactNode; children?: ReactNode }

export function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      {children && <p className={styles.description}>{children}</p>}
    </header>
  )
}
