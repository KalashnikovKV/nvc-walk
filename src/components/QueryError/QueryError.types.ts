export type QueryErrorProps = {
  error: Error
  /** Repeats the failed request; without it the user can still reload the page. */
  onRetry?: () => void
}
