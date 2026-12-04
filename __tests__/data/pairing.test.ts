import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Pairing, PairingService, PairingState, PairingStatus } from '@/data'
import { ApiError } from '@/data/api'
import { PairingSession } from '@/data/pairing'
import { logger } from '@/utils'

const POLL_MS = 2000

const pairing = (code: string): Pairing => ({
  code,
  qr: `nvcmaps://pair?s=${code}`,
  expires_at: '2026-11-16T12:02:00Z',
})

/** The service answers the claims in turn, then keeps saying "pending". */
function fakeService(answers: PairingStatus['status'][]) {
  let started = 0
  return {
    start: vi.fn(async () => pairing(`CODE${++started}`)),
    claim: vi.fn(async (): Promise<PairingStatus> => ({ status: answers.shift() ?? 'pending' })),
    qrImage: vi.fn(async (text: string) => `data:image/png;qr=${text}`),
  } satisfies PairingService
}

/** Lets the pending promises of a step settle without running the next timer. */
const settle = () => vi.advanceTimersByTimeAsync(0)

describe('PairingSession', () => {
  let states: PairingState[]

  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(logger, 'error').mockImplementation(() => {})
    states = []
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('shows a code, asks every two seconds and reports the approval', async () => {
    const service = fakeService(['pending', 'connected'])
    new PairingSession((state) => states.push(state), service, POLL_MS).start()

    await settle()
    expect(states.at(-1)).toEqual({
      kind: 'waiting',
      code: 'CODE1',
      qrImage: 'data:image/png;qr=nvcmaps://pair?s=CODE1',
      expiresAt: Date.parse('2026-11-16T12:02:00Z'),
    })
    expect(service.claim).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(POLL_MS)
    expect(service.claim).toHaveBeenCalledTimes(1)
    expect(states.at(-1)?.kind).toBe('waiting')

    await vi.advanceTimersByTimeAsync(POLL_MS)
    expect(states.at(-1)).toEqual({ kind: 'connected' })
  })

  it('replaces an expired code without showing an error', async () => {
    const service = fakeService(['expired'])
    new PairingSession((state) => states.push(state), service, POLL_MS).start()

    await settle()
    await vi.advanceTimersByTimeAsync(POLL_MS)

    expect(service.start).toHaveBeenCalledTimes(2)
    expect(states.map((state) => state.kind)).toEqual(['waiting', 'waiting'])
    expect(states.at(-1)).toMatchObject({ code: 'CODE2' })
  })

  it('reports a failed call as an error', async () => {
    const service = fakeService([])
    service.claim.mockRejectedValueOnce(new Error('Cannot reach NVC Maps.'))
    new PairingSession((state) => states.push(state), service, POLL_MS).start()

    await settle()
    await vi.advanceTimersByTimeAsync(POLL_MS)

    expect(states.at(-1)).toEqual({ kind: 'error', error: new Error('Cannot reach NVC Maps.') })
    expect(logger.error).toHaveBeenCalledWith(
      'Connecting this computer failed',
      new Error('Cannot reach NVC Maps.'),
    )
  })

  it('asks again after a passing failure and gives up after three in a row', async () => {
    const service = fakeService(['pending', 'connected'])
    const offline = new ApiError(0, 'Cannot reach NVC Maps. Check your internet connection.')
    service.claim.mockRejectedValueOnce(offline).mockRejectedValueOnce(new ApiError(503, 'Busy'))
    new PairingSession((state) => states.push(state), service, POLL_MS).start()

    await settle()
    await vi.advanceTimersByTimeAsync(POLL_MS * 4)

    expect(states.some((state) => state.kind === 'error')).toBe(false)
    expect(states.at(-1)).toEqual({ kind: 'connected' })

    const failing = fakeService([])
    failing.claim.mockRejectedValue(new ApiError(429, 'Too many requests.'))
    const later: PairingState[] = []
    new PairingSession((state) => later.push(state), failing, POLL_MS).start()
    await settle()
    await vi.advanceTimersByTimeAsync(POLL_MS * 2)
    expect(later.some((state) => state.kind === 'error')).toBe(false)
    await vi.advanceTimersByTimeAsync(POLL_MS)
    expect(later.at(-1)).toEqual({ kind: 'error', error: new ApiError(429, 'Too many requests.') })
    expect(failing.claim).toHaveBeenCalledTimes(3)
  })

  it('turns a failure that is not an Error into one', async () => {
    const service = fakeService([])
    service.start.mockRejectedValueOnce('no code')
    new PairingSession((state) => states.push(state), service, POLL_MS).start()

    await settle()

    expect(states.at(-1)).toEqual({ kind: 'error', error: new Error('no code') })
  })

  it('ignores answers that arrive after it was stopped', async () => {
    // Stopped while the first code is on its way.
    const starting = fakeService([])
    const early = new PairingSession((state) => states.push(state), starting, POLL_MS)
    early.start()
    early.stop()
    await settle()

    // Stopped while a claim is on its way: neither its answer nor its failure is reported.
    for (const answer of [
      () => Promise.resolve({ status: 'connected' as const }),
      () => Promise.reject(new Error('late')),
    ]) {
      const service = fakeService([])
      const session = new PairingSession(() => {}, service, POLL_MS)
      session.start()
      await settle()
      service.claim.mockImplementationOnce(() => {
        session.stop()
        return answer()
      })
      await vi.advanceTimersByTimeAsync(POLL_MS)
    }

    expect(states).toEqual([])
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('stops asking and stays quiet once stopped', async () => {
    const service = fakeService(['connected'])
    const session = new PairingSession((state) => states.push(state), service, POLL_MS)
    session.start()
    await settle()

    session.stop()
    await vi.advanceTimersByTimeAsync(POLL_MS * 3)

    expect(service.claim).not.toHaveBeenCalled()
    expect(states.map((state) => state.kind)).toEqual(['waiting'])
  })

  describe('in a tab nobody looks at', () => {
    const tab = (hidden: boolean) => {
      vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden)
      document.dispatchEvent(new Event('visibilitychange'))
    }

    it('does not ask while hidden, and asks once when shown again', async () => {
      tab(true)
      const service = fakeService(['connected'])
      new PairingSession((state) => states.push(state), service, POLL_MS).start()
      await settle()

      await vi.advanceTimersByTimeAsync(POLL_MS * 5)
      expect(service.claim).not.toHaveBeenCalled()

      // Another change that leaves it hidden is no reason to ask.
      document.dispatchEvent(new Event('visibilitychange'))
      expect(service.claim).not.toHaveBeenCalled()

      tab(false)
      await settle()
      expect(service.claim).toHaveBeenCalledTimes(1)
      expect(states.at(-1)).toEqual({ kind: 'connected' })
    })

    it('forgets the tab once stopped', async () => {
      tab(true)
      const service = fakeService(['connected'])
      const session = new PairingSession((state) => states.push(state), service, POLL_MS)
      session.start()
      await settle()
      await vi.advanceTimersByTimeAsync(POLL_MS)

      session.stop()
      tab(false)
      await settle()

      expect(service.claim).not.toHaveBeenCalled()
    })
  })
})
