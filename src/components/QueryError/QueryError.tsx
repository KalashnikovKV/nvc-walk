import { ApiError } from '@/data'
import { reloadPage } from '@/utils'
import { Alert, AlertTone } from '../Alert'
import { Button, ButtonVariant } from '../Button'
import styles from './QueryError.module.css'
import type { QueryErrorProps } from './QueryError.types'

/** Every error says what happened and offers a way out: try again or reload the page. */
export function QueryError({ error, onRetry }: QueryErrorProps) {
  const message = error instanceof ApiError ? error.message : 'Something went wrong.'
  return (
    <div className={styles.box}>
      <Alert tone={AlertTone.Error}>{message}</Alert>
      <div className={styles.actions}>
        {onRetry && <Button onClick={onRetry}>Try again</Button>}
        <Button variant={ButtonVariant.Secondary} onClick={() => reloadPage()}>
          Reload page
        </Button>
      </div>
    </div>
  )
}
