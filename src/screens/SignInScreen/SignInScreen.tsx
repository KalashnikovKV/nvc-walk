import { useQueryClient } from '@tanstack/react-query'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { Alert, AlertTone, Loading, PageHeader } from '@/components'
import { queryKeys } from '@/data'
import { useSessionQuery } from '@/data/hooks'
import { routes } from '@/res'
import { PairingPanel } from './PairingPanel'
import styles from './SignInScreen.module.css'

/** Sign in without an account: the phone app approves this computer by QR code or code. */
export function SignInScreen() {
  const [params] = useSearchParams()
  const session = useSessionQuery()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  // No code is requested for a browser that is already signed in.
  if (session.isPending) return <Loading label="Checking your sign-in…" />
  if (session.data) return <Navigate to={routes.maps()} replace />

  const onConnected = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.session })
    navigate(routes.maps(), { replace: true })
  }

  return (
    <>
      <PageHeader title="Sign in to NVC Maps">
        Check your maps, walk them and download them for your game on this computer. There is no
        password: your phone with the NVC Maps app is the key.
      </PageHeader>
      {params.get('link') === 'expired' && (
        <Alert tone={AlertTone.Error}>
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
