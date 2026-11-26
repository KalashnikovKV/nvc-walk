import { useEffect, type ReactNode } from 'react'
import styles from './PageHeader.module.css'

export type PageHeaderProps = { title: ReactNode; children?: ReactNode }

const BRAND = 'NVC Maps'

/** The page's title, also on its browser tab: "Map of 14 Nov, 18:03 · NVC Maps". */
export function PageHeader({ title, children }: PageHeaderProps) {
  useEffect(() => {
    if (typeof title !== 'string') return
    document.title = title.includes(BRAND) ? title : `${title} · ${BRAND}`
  }, [title])

  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      {children && <p className={styles.description}>{children}</p>}
    </header>
  )
}
