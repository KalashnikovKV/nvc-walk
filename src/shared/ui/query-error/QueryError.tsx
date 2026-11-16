import { ApiError } from '@/shared/api'
import { Alert } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import styles from './QueryError.module.css'

type Props = {
  error: Error
  /** Repeats the failed request; without it the user can still reload the page. */
  onRetry?: () => void
}

/** Every error says what happened and offers a way out: try again or reload the page. */
export function QueryError({ error, onRetry }: Props) {
  const message = error instanceof ApiError ? error.message : 'Something went wrong.'
  return (
    <div className={styles.box}>
      <Alert tone="error">{message}</Alert>
      <div className={styles.actions}>
        {onRetry && <Button onClick={onRetry}>Try again</Button>}
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Reload page
        </Button>
      </div>
    </div>
  )
}
