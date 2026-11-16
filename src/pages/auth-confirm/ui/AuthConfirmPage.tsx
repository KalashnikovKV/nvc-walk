import { Navigate, useNavigate, useParams } from 'react-router'
import { RedeemLogin } from '@/features/redeem-login'
import { routes } from '@/shared/config/routes'
import { PageHeader } from '@/shared/ui/page-header'

/** A one-time link from the NVC Maps team (`nvc-service login-link`), for support cases. */
export function AuthConfirmPage() {
  const { token } = useParams()
  const navigate = useNavigate()
  if (!token) return <Navigate to={routes.login()} replace />
  return (
    <>
      <PageHeader title="Sign in with a team link">
        The link opens the maps it was issued for. Continue to see them on this computer.
      </PageHeader>
      <RedeemLogin token={token} onSignedIn={() => navigate(routes.maps(), { replace: true })} />
    </>
  )
}
