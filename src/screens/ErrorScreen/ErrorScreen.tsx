import { useEffect } from 'react'
import { Link, useRouteError } from 'react-router'
import { Button, buttonClassName, ButtonVariant, PageHeader } from '@/components'
import { routes } from '@/res'
import { logger, reloadPage } from '@/utils'
import styles from './ErrorScreen.module.css'

/** A screen that broke still offers both ways out: reload it or go back to the maps. */
export function ErrorScreen() {
  const error = useRouteError()
  useEffect(() => logger.error('A screen could not be shown', error), [error])
  return (
    <>
      <PageHeader title="This page could not be shown">
        Something went wrong while showing it. Reload the page or go back to your maps.
      </PageHeader>
      <div className={styles.actions}>
        <Button onClick={() => reloadPage()}>Reload page</Button>
        <Link className={buttonClassName(ButtonVariant.Secondary)} to={routes.maps()}>
          Go to my maps
        </Link>
      </div>
    </>
  )
}
