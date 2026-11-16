import QRCode from 'qrcode'
import { useEffect, useRef, useState } from 'react'
import { postJson, type ApiSchemas } from '@/shared/api'

type Pairing = ApiSchemas['schemas']['Pairing']
type PairingStatus = ApiSchemas['schemas']['PairingStatus']

const POLL_MS = 2000

export type PairingState =
  | { kind: 'starting' }
  | { kind: 'waiting'; code: string; qrImage: string; expiresAt: number }
  | { kind: 'connected' }
  | { kind: 'error'; error: Error }

/**
 * Asks the service to connect this computer and waits for the phone to approve.
 *
 * The secret that takes the session stays in an httpOnly cookie the page cannot read; the QR
 * code and the code only tell the phone which computer asks. When they expire (2 minutes) a
 * new pair is made, so the user never sees an "expired" error here.
 */
export function usePairing(onConnected: () => void) {
  const [state, setState] = useState<PairingState>({ kind: 'starting' })
  const [attempt, setAttempt] = useState(0)
  const connected = useRef(onConnected)
  connected.current = onConnected

  useEffect(() => {
    let cancelled = false
    let timer: number | undefined
    const fail = (error: unknown) => {
      if (!cancelled) setState({ kind: 'error', error: error as Error })
    }

    const poll = () => {
      timer = window.setTimeout(() => {
        postJson<PairingStatus>('/api/pairings/claim')
          .then(({ status }) => {
            if (cancelled) return
            if (status === 'connected') {
              setState({ kind: 'connected' })
              connected.current()
            } else if (status === 'expired') {
              void start()
            } else {
              poll()
            }
          })
          .catch(fail)
      }, POLL_MS)
    }

    const start = async () => {
      try {
        const pairing = await postJson<Pairing>('/api/pairings')
        const qrImage = await QRCode.toDataURL(pairing.qr, {
          errorCorrectionLevel: 'M',
          margin: 1,
          width: 240,
        })
        if (cancelled) return
        setState({
          kind: 'waiting',
          code: pairing.code,
          qrImage,
          expiresAt: Date.parse(pairing.expires_at),
        })
        poll()
      } catch (error) {
        fail(error)
      }
    }

    void start()
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [attempt])

  const retry = () => {
    setState({ kind: 'starting' })
    setAttempt((value) => value + 1)
  }
  return { state, retry }
}
