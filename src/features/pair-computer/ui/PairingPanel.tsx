import { useEffect, useState } from 'react'
import { formatDuration } from '@/shared/lib/format'
import { Loading } from '@/shared/ui/loading'
import { QueryError } from '@/shared/ui/query-error'
import { usePairing } from '../model/usePairing'
import styles from './PairingPanel.module.css'

function useSecondsLeft(until: number | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (until === null) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [until])
  return until === null ? 0 : Math.max(0, (until - now) / 1000)
}

/** The QR code and the code that connect this computer to the NVC Maps app on a phone. */
export function PairingPanel({ onConnected }: { onConnected: () => void }) {
  const { state, retry } = usePairing(onConnected)
  const secondsLeft = useSecondsLeft(state.kind === 'waiting' ? state.expiresAt : null)

  if (state.kind === 'starting') return <Loading label="Preparing a code…" />
  if (state.kind === 'error') return <QueryError error={state.error} onRetry={retry} />
  if (state.kind === 'connected') return <Loading label="Connected. Opening your maps…" />

  return (
    <section className={styles.panel} aria-labelledby="pair-title">
      <img
        className={styles.qr}
        src={state.qrImage}
        width={240}
        height={240}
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
