import { Link } from 'react-router'
import styles from './Breadcrumbs.module.css'

/** One step of the path; the last one is the current page and has no link. */
type Crumb = { label: string; to?: string }

export type BreadcrumbsProps = { items: Crumb[] }

/**
 * Where the page sits: My maps › Map of 3 Nov, 17:03 › Walk check. The first crumb carries a
 * back arrow, so the way back is always at the top left of the page. A crumb with an address
 * is a link even when it is the only one (a map that failed to load still leads back).
 */
export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav className={styles.nav} aria-label="Breadcrumb">
      <ol className={styles.list}>
        {items.map((item, index) => {
          const last = index === items.length - 1
          return (
            <li key={`${item.label}-${index}`} className={styles.item}>
              {item.to ? (
                <Link to={item.to} className={styles.link}>
                  {index === 0 && (
                    <span className={styles.arrow} aria-hidden="true">
                      ‹
                    </span>
                  )}
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? 'page' : undefined}>{item.label}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
