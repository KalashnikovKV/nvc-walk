import { useEffect, useRef, useState } from 'react'
import { PairingSession } from '../pairing'
import { PairingStep, type PairingState } from '../types'

/** Connects this computer to a phone; `retry` starts over after an error. */
export function usePairing(onConnected: () => void) {
  const [state, setState] = useState<PairingState>({ kind: PairingStep.Starting })
  const [attempt, setAttempt] = useState(0)
  const connected = useRef(onConnected)

  useEffect(() => {
    connected.current = onConnected
  })

  useEffect(() => {
    const session = new PairingSession((next) => {
      setState(next)
      if (next.kind === PairingStep.Connected) connected.current()
    })
    session.start()
    return () => session.stop()
  }, [attempt])

  const retry = () => {
    setState({ kind: PairingStep.Starting })
    setAttempt((value) => value + 1)
  }
  return { state, retry }
}
