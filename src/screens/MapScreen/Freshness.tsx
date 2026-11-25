import { useState } from 'react'
import { Button, ButtonVariant } from '@/components'
import { formatAgo, useNow } from '@/utils'
import styles from './MapScreen.module.css'
import type { FreshnessProps } from './MapScreen.types'

/** "Updated 12 s ago · Refresh" while a map is still being built. */
export function Freshness({ updatedAt, onRefresh }: FreshnessProps) {
  const seconds = Math.max(0, (useNow() - updatedAt) / 1000)
  // Only the press shows the spinner: the page also reads the job every 3 seconds by itself.
  const [refreshing, setRefreshing] = useState(false)
  const refresh = () => {
    setRefreshing(true)
    void onRefresh().finally(() => setRefreshing(false))
  }
  return (
    <p className={styles.freshness}>
      Updated {formatAgo(seconds)} ·{' '}
      <Button variant={ButtonVariant.Secondary} busy={refreshing} onClick={refresh}>
        Refresh
      </Button>
    </p>
  )
}
