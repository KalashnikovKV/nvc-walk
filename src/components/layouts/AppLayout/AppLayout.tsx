import { Link, Outlet, useNavigate, useNavigation } from 'react-router'
import { SessionKind } from '@/data'
import { useSessionQuery, useSignOut } from '@/data/hooks'
import { routes } from '@/res'
import { Alert } from '../../Alert/Alert'
import { AlertTone } from '../../Alert/AlertTone'
import { Button } from '../../Button/Button'
import { ButtonVariant } from '../../Button/buttonClassName'
import { Loading } from '../../Loading/Loading'
import styles from './AppLayout.module.css'

/** Frame of every screen: the brand, who is signed in and how to leave, how long data is kept. */
export function AppLayout() {
  const { data: session } = useSessionQuery()
  const signOut = useSignOut()
  const navigate = useNavigate()
  // The chunk of the next screen is loading: the page stays as it is, so say that it is coming.
  const opening = useNavigation().state === 'loading'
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
              busy={signOut.isPending}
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
        {signOut.error && <Alert tone={AlertTone.Error}>{signOut.error.message}</Alert>}
        {opening && <Loading label="Opening the page…" />}
        <Outlet />
      </main>
      <footer className={styles.footer}>
        {reviewer
          ? 'This reviewer workspace and the maps built in it are deleted after 7 days.'
          : 'Captures and map packages are kept for 90 days after you last open them, then deleted. Sound is not used or stored.'}{' '}
        <Link to={routes.privacy()} className={styles.footerLink}>
          Privacy
        </Link>
      </footer>
    </div>
  )
}
