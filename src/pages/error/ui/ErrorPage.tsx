import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { routes } from '@/shared/config/routes'
import { Alert } from '@/shared/ui/alert'
import { Button, buttonClassName } from '@/shared/ui/button'
import { PageHeader } from '@/shared/ui/page-header'
import styles from './ErrorPage.module.css'

/** A page that broke still offers both ways out: reload it or go back to the maps. */
export function ErrorPage() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  return (
    <>
      <PageHeader title={notFound ? 'This page does not exist' : 'This page could not be shown'}>
        {notFound
          ? 'The address may be mistyped, or the map was deleted.'
          : 'Something went wrong while showing it. Reload the page or go back to your maps.'}
      </PageHeader>
      {isRouteErrorResponse(error) && (
        <Alert tone="error">
          {error.status}: {error.statusText}
        </Alert>
      )}
      <div className={styles.actions}>
        <Button onClick={() => window.location.reload()}>Reload page</Button>
        <Link className={buttonClassName('secondary')} to={routes.maps()}>
          Go to my maps
        </Link>
      </div>
    </>
  )
}
