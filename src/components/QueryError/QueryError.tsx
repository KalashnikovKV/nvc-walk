import { useState } from 'react'
import { ApiError } from '@/data'
import { reloadPage } from '@/utils'
import { Alert } from '../Alert/Alert'
import { AlertTone } from '../Alert/AlertTone'
import { Button } from '../Button/Button'
import { ButtonVariant } from '../Button/buttonClassName'
import styles from './QueryError.module.css'

export type QueryErrorProps = {
  error: Error
  /** Repeats the failed request; a returned promise keeps Try again busy until it settles.
   *  Without it the user can still reload the page. */
  onRetry?: () => unknown
}

/** Every error says what happened and offers a way out: try again or reload the page. */
export function QueryError({ error, onRetry }: QueryErrorProps) {
  const message = error instanceof ApiError ? error.message : 'Something went wrong.'
  const [retrying, setRetrying] = useState(false)
  const retry = () => {
    const pending = onRetry?.()
    if (pending instanceof Promise) {
      setRetrying(true)
      void pending.finally(() => setRetrying(false))
    }
  }
  return (
    <div className={styles.box}>
      <Alert tone={AlertTone.Error}>{message}</Alert>
      <div className={styles.actions}>
        {onRetry && (
          <Button busy={retrying} onClick={retry}>
            Try again
          </Button>
        )}
        <Button variant={ButtonVariant.Secondary} onClick={() => reloadPage()}>
          Reload page
        </Button>
      </div>
    </div>
  )
}
