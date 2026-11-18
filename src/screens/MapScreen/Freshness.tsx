import { Button, ButtonVariant } from '@/components'
import { useNow } from '@/data/hooks'
import { formatAgo } from '@/utils'
import styles from './MapScreen.module.css'
import type { FreshnessProps } from './MapScreen.types'

/** "Updated 12 s ago · Refresh" while a map is still being built. */
export function Freshness({ updatedAt, onRefresh }: FreshnessProps) {
  const seconds = Math.max(0, (useNow() - updatedAt) / 1000)
  return (
    <p className={styles.freshness}>
      Updated {formatAgo(seconds)} ·{' '}
      <Button variant={ButtonVariant.Secondary} onClick={onRefresh}>
        Refresh
      </Button>
    </p>
  )
}
