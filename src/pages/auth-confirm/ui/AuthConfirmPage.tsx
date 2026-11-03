import { Navigate, useNavigate, useParams } from 'react-router'
import { RedeemLogin } from '@/features/redeem-login'
import { routes } from '@/shared/config/routes'
import { PageHeader } from '@/shared/ui/page-header'

export function AuthConfirmPage() {
  const { token } = useParams()
  const navigate = useNavigate()
  if (!token) return <Navigate to={routes.login()} replace />
  return (
    <>
      <PageHeader title="Войти в NVC Maps">
        Браузер откроет задания телефона, с которого пришла ссылка.
      </PageHeader>
      <RedeemLogin token={token} onSignedIn={() => navigate(routes.jobs(), { replace: true })} />
    </>
  )
}
