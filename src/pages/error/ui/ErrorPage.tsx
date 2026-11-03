import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { routes } from '@/shared/config/routes'
import { Alert } from '@/shared/ui/alert'
import { buttonClassName } from '@/shared/ui/button'

export function ErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status}: ${error.statusText}`
    : 'Страница сломалась. Обновите её или вернитесь к списку заданий.'
  return (
    <>
      <Alert tone="error">{message}</Alert>
      <p>
        <Link className={buttonClassName('secondary')} to={routes.jobs()}>
          К заданиям
        </Link>
      </p>
    </>
  )
}
