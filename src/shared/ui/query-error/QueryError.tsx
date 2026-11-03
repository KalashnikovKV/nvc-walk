import { ApiError } from '@/shared/api'
import { Alert } from '@/shared/ui/alert'

export function QueryError({ error }: { error: Error }) {
  return (
    <Alert tone="error">{error instanceof ApiError ? error.message : 'Что-то пошло не так.'}</Alert>
  )
}
