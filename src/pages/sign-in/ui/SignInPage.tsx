import { useQueryClient } from '@tanstack/react-query'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { sessionKey, useSessionQuery } from '@/entities/session'
import { PairingPanel } from '@/features/pair-computer'
import { routes } from '@/shared/config/routes'
import { Alert } from '@/shared/ui/alert'
import { PageHeader } from '@/shared/ui/page-header'
import styles from './SignInPage.module.css'

/** Sign in without an account: the phone app approves this computer by QR code or code. */
export function SignInPage() {
  const [params] = useSearchParams()
  const session = useSessionQuery()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  if (session.data) return <Navigate to={routes.maps()} replace />

  const onConnected = () => {
    void queryClient.invalidateQueries({ queryKey: sessionKey })
    navigate(routes.maps(), { replace: true })
  }

  return (
    <>
      <PageHeader title="Sign in to NVC Maps">
        Check your maps, walk them and download them for your game on this computer. There is no
        password: your phone with the NVC Maps app is the key.
      </PageHeader>
      {params.get('link') === 'expired' && (
        <Alert tone="error">
          This reviewer link no longer works. Ask the NVC Maps team for the new one.
        </Alert>
      )}
      <PairingPanel onConnected={onConnected} />
      <p className={styles.reviewer}>
        Reviewing NVC Maps without an iPhone? Open the reviewer link you were given: it shows sample
        captures you can build here.
      </p>
    </>
  )
}
