import { Link, Outlet, useNavigate } from 'react-router'
import { SessionKind } from '@/data'
import { useSessionQuery, useSignOut } from '@/data/hooks'
import { routes } from '@/navigation/routes'
import { Button, ButtonVariant } from '../../Button'
import styles from './AppLayout.module.css'

/** Frame of every screen: the brand, who is signed in and how to leave, how long data is kept. */
export function AppLayout() {
  const { data: session } = useSessionQuery()
  const signOut = useSignOut()
  const navigate = useNavigate()
  const reviewer = session?.kind === SessionKind.Guest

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
              variant={ButtonVariant.Secondary}
              disabled={signOut.isPending}
              onClick={() =>
                signOut.mutate(undefined, {
                  onSuccess: () => navigate(routes.login(), { replace: true }),
                })
              }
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
