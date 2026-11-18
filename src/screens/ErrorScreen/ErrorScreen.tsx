import { useEffect } from 'react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { Alert, AlertTone, Button, buttonClassName, ButtonVariant, PageHeader } from '@/components'
import { routes } from '@/navigation/routes'
import { logger, reloadPage } from '@/utils'
import styles from './ErrorScreen.module.css'

/** A screen that broke still offers both ways out: reload it or go back to the maps. */
export function ErrorScreen() {
  const error = useRouteError()
  useEffect(() => logger.error('A screen could not be shown', error), [error])
  const notFound = isRouteErrorResponse(error) && error.status === 404
  return (
    <>
      <PageHeader title={notFound ? 'This page does not exist' : 'This page could not be shown'}>
        {notFound
          ? 'The address may be mistyped, or the map was deleted.'
          : 'Something went wrong while showing it. Reload the page or go back to your maps.'}
      </PageHeader>
      {isRouteErrorResponse(error) && (
        <Alert tone={AlertTone.Error}>
          {error.status}: {error.statusText}
        </Alert>
      )}
      <div className={styles.actions}>
        <Button onClick={() => reloadPage()}>Reload page</Button>
        <Link className={buttonClassName(ButtonVariant.Secondary)} to={routes.maps()}>
          Go to my maps
        </Link>
      </div>
    </>
  )
}
