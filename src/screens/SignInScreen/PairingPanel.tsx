import { Loading, QueryError } from '@/components'
import { PairingStep } from '@/data'
import { useNow, usePairing } from '@/data/hooks'
import { PAIRING_QR_SIZE_PX } from '@/res'
import { formatDuration } from '@/utils'
import styles from './PairingPanel.module.css'
import type { PairingPanelProps } from './SignInScreen.types'

/** The QR code and the code that connect this computer to the NVC Maps app on a phone. */
export function PairingPanel({ onConnected }: PairingPanelProps) {
  const { state, retry } = usePairing(onConnected)
  const now = useNow(1000, state.kind === PairingStep.Waiting)

  if (state.kind === PairingStep.Starting) return <Loading label="Preparing a code…" />
  if (state.kind === PairingStep.Error) return <QueryError error={state.error} onRetry={retry} />
  if (state.kind === PairingStep.Connected) return <Loading label="Connected. Opening your maps…" />

  const secondsLeft = Math.max(0, (state.expiresAt - now) / 1000)
  return (
    <section className={styles.panel} aria-labelledby="pair-title">
      <img
        className={styles.qr}
        src={state.qrImage}
        width={PAIRING_QR_SIZE_PX}
        height={PAIRING_QR_SIZE_PX}
        alt="QR code that connects this computer to the NVC Maps app"
      />
      <div className={styles.steps}>
        <h2 id="pair-title" className={styles.title}>
          Connect this computer to your phone
        </h2>
        <ol className={styles.list}>
          <li>Open NVC Maps on your iPhone.</li>
          <li>
            Go to <strong>My maps</strong> and tap <strong>Use on a computer</strong>.
          </li>
          <li>Scan this QR code and confirm on the phone.</li>
        </ol>
        <p className={styles.alt}>
          Can&apos;t scan? Tap <strong>Enter code instead</strong> on the phone and type
        </p>
        <p className={styles.code} aria-label={`Code ${state.code.split('').join(' ')}`}>
          {state.code}
        </p>
        <p className={styles.wait} role="status">
          Waiting for your phone… A new code appears in {formatDuration(secondsLeft)}.
        </p>
      </div>
    </section>
  )
}
