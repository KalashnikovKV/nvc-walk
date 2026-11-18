import type { Pairing, PairingStatus } from './api'

/** Where connecting this computer stands. */
export const PairingStep = {
  Starting: 'starting',
  Waiting: 'waiting',
  Connected: 'connected',
  Error: 'error',
} as const

export type PairingStep = (typeof PairingStep)[keyof typeof PairingStep]

/** Connecting this computer: a code on screen until the phone approves it. */
export type PairingState =
  | { kind: typeof PairingStep.Starting }
  | {
      kind: typeof PairingStep.Waiting
      code: string
      qrImage: string
      expiresAt: number
    }
  | { kind: typeof PairingStep.Connected }
  | { kind: typeof PairingStep.Error; error: Error }

/** What a pairing needs from outside: the service calls and the QR drawing. */
export type PairingService = {
  start(): Promise<Pairing>
  claim(): Promise<PairingStatus>
  qrImage(text: string): Promise<string>
}
