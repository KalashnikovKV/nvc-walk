import { Navigate, useNavigate, useParams } from 'react-router'
import { Alert, AlertTone, Button, PageHeader, QueryError } from '@/components'
import { hasStatus } from '@/data'
import { useRedeemTeamLink } from '@/data/hooks'
import { routes } from '@/res'
import styles from './TeamLinkScreen.module.css'

/**
 * A one-time link from the NVC Maps team (`nvc-service login-link`), for support cases. It
 * signs in only on an explicit click (a POST), never on opening: a link sent by a stranger
 * cannot silently put this browser into their account.
 */
export function TeamLinkScreen() {
  const { token } = useParams()
  const navigate = useNavigate()
  const redeem = useRedeemTeamLink()

  if (!token) return <Navigate to={routes.login()} replace />

  const spent = hasStatus(redeem.error, 410)
  return (
    <>
      <PageHeader title="Sign in with a team link">
        The link opens the maps it was issued for. Continue to see them on this computer.
      </PageHeader>
      <div className={styles.panel}>
        <Alert tone={AlertTone.Info}>
          This one-time link was issued by the NVC Maps team. Continue only if you asked them for
          it.
        </Alert>
        {spent && (
          <Alert tone={AlertTone.Error}>
            This link has already been used or has expired. Ask the NVC Maps team for a new one.
          </Alert>
        )}
        {redeem.error && !spent && <QueryError error={redeem.error} />}
        <div>
          <Button
            busy={redeem.isPending}
            disabled={spent}
            onClick={() =>
              redeem.mutate(token, {
                onSuccess: () => navigate(routes.maps(), { replace: true }),
              })
            }
          >
            Continue
          </Button>
        </div>
      </div>
    </>
  )
}
