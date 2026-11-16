import { Link, Outlet } from 'react-router'
import { useSessionQuery } from '@/entities/session'
import { useSignOut } from '@/features/sign-out'
import { routes } from '@/shared/config/routes'
import { Button } from '@/shared/ui/button'
import styles from './AppLayout.module.css'

/** Page frame for every route: brand, who is signed in and how to leave, data retention. */
export function AppLayout() {
  const { data: session } = useSessionQuery()
  const signOut = useSignOut()
  const reviewer = session?.kind === 'guest'
  return (
    <div className={styles.app}>
      <header className={styles.nav}>
        <Link to={routes.maps()} className={styles.brand}>
          NVC <span>Maps</span>
        </Link>
        {session && (
          <div className={styles.account}>
            <span className={styles.who}>
              {reviewer ? 'Reviewer workspace' : 'Signed in with your phone'}
            </span>
            <Button
              variant="secondary"
              disabled={signOut.isPending}
              onClick={() => signOut.mutate()}
            >
              Sign out
            </Button>
          </div>
        )}
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        {reviewer
          ? 'This reviewer workspace and the maps built in it are deleted after 7 days.'
          : 'Captures and map packages are kept for 90 days after you last open them, then deleted. Sound is not used or stored.'}
      </footer>
    </div>
  )
}
