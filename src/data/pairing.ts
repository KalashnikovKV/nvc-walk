import { PAIRING_POLL_MS, PAIRING_QR_SIZE_PX } from '@/res'
import { logger } from '@/utils'
import { api, ApiError } from './api'
import { PairingClaim, PairingStep, type PairingService, type PairingState } from './types'

/** A claim that fails this many times in a row for a passing reason (no network, 429, 5xx) ends
 * the attempt; a single blip only delays the next question. */
const MAX_CLAIM_FAILURES = 3

const isPassing = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 0 || error.status === 429 || error.status >= 500)

/** The service calls and the QR drawing of a real pairing; a test passes its own. */
const pairingService: PairingService = {
  start: () => api.pairing.start(),
  claim: () => api.pairing.claim(),
  // Loaded only when the sign-in page draws a code, so the library stays out of the first bundle.
  qrImage: async (text) => {
    const { default: QRCode } = await import('qrcode')
    // Drawn three times larger than shown, so the modules stay sharp on phone and Retina screens.
    return QRCode.toDataURL(text, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: PAIRING_QR_SIZE_PX * 3,
    })
  },
}

/**
 * One attempt to connect this computer to a phone: ask the service for a code, then ask every
 * few seconds whether the phone approved it. An expired code (2 minutes) is replaced by a new
 * one, so the user never sees an "expired" error.
 *
 * The secret that takes the session stays in an httpOnly cookie the page cannot read; the QR
 * code and the code only tell the phone which computer asks. No React here: the whole flow is
 * tested with fake timers.
 */
export class PairingSession {
  private readonly onChange: (state: PairingState) => void
  private readonly service: PairingService
  private readonly pollMs: number
  private timer: ReturnType<typeof setTimeout> | undefined
  private stopped = false
  private claimFailures = 0
  private readonly resume = () => {
    if (document.hidden) return
    document.removeEventListener('visibilitychange', this.resume)
    void this.claim()
  }

  constructor(
    onChange: (state: PairingState) => void,
    service: PairingService = pairingService,
    pollMs: number = PAIRING_POLL_MS,
  ) {
    this.onChange = onChange
    this.service = service
    this.pollMs = pollMs
  }

  start(): void {
    void this.requestCode()
  }

  /** No more calls and no more state changes, e.g. when the page is left. */
  stop(): void {
    this.stopped = true
    clearTimeout(this.timer)
    document.removeEventListener('visibilitychange', this.resume)
  }

  private async requestCode(): Promise<void> {
    try {
      const pairing = await this.service.start()
      const qrImage = await this.service.qrImage(pairing.qr)
      if (this.stopped) return
      this.onChange({
        kind: PairingStep.Waiting,
        code: pairing.code,
        qrImage,
        expiresAt: Date.parse(pairing.expires_at),
      })
      this.scheduleClaim()
    } catch (error) {
      this.fail(error)
    }
  }

  private scheduleClaim(): void {
    this.timer = setTimeout(() => {
      // A tab nobody looks at does not poll; it asks once when it is shown again.
      if (document.hidden) document.addEventListener('visibilitychange', this.resume)
      else void this.claim()
    }, this.pollMs)
  }

  private async claim(): Promise<void> {
    try {
      const { status } = await this.service.claim()
      if (this.stopped) return
      this.claimFailures = 0
      if (status === PairingClaim.Connected) this.onChange({ kind: PairingStep.Connected })
      else if (status === PairingClaim.Expired) await this.requestCode()
      else this.scheduleClaim()
    } catch (error) {
      if (!this.stopped && isPassing(error) && ++this.claimFailures < MAX_CLAIM_FAILURES) {
        // The code the phone may have just scanned stays valid: ask again instead of failing.
        this.scheduleClaim()
        return
      }
      this.fail(error)
    }
  }

  private fail(error: unknown): void {
    if (this.stopped) return
    logger.error('Connecting this computer failed', error)
    this.onChange({
      kind: PairingStep.Error,
      error: error instanceof Error ? error : new Error(String(error)),
    })
  }
}
