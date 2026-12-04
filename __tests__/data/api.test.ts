// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClient, ApiError, api, hasStatus, toApiError } from '@/data/api'

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })

describe('toApiError', () => {
  it('reads a plain detail', async () => {
    const error = await toApiError(json(404, { detail: 'This map was not found.' }))
    expect([error.status, error.message]).toEqual([404, 'This map was not found.'])
  })

  it('reads the message of a rejected bundle', async () => {
    const error = await toApiError(
      json(400, {
        detail: { message: 'The capture is missing: camera poses.', missing: ['camera poses'] },
      }),
    )
    expect(error.message).toBe('The capture is missing: camera poses.')
  })

  it('falls back when the body is not JSON', async () => {
    const error = await toApiError(new Response('<html>', { status: 502 }))
    expect(error.message).toBe('NVC Maps did not answer. Try again in a moment.')
  })
})

describe('hasStatus', () => {
  it('tells the status of an ApiError and nothing else', () => {
    expect(hasStatus(new ApiError(401, 'No session.'), 401)).toBe(true)
    expect(hasStatus(new ApiError(500, 'Broken.'), 401)).toBe(false)
    expect(hasStatus(new Error('401'), 401)).toBe(false)
    expect(hasStatus(undefined, 401)).toBe(false)
  })
})

describe('ApiClient', () => {
  it('sends same-origin requests with the session cookie and reads JSON', async () => {
    const send = vi.fn(async () => json(200, { kind: 'device' }))
    const client = new ApiClient(send)

    await expect(client.get('/api/session')).resolves.toEqual({ kind: 'device' })
    expect(send).toHaveBeenCalledWith('/api/session', {
      credentials: 'same-origin',
      signal: undefined,
    })
  })

  it('posts JSON and reads an empty answer as undefined', async () => {
    const send = vi.fn(async () => new Response(null, { status: 204 }))
    const client = new ApiClient(send)

    await expect(client.post('/api/auth/redeem', { token: 't' })).resolves.toBeUndefined()
    expect(send).toHaveBeenCalledWith('/api/auth/redeem', {
      credentials: 'same-origin',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"token":"t"}',
    })
  })

  it('turns an error answer into an ApiError with the service words', async () => {
    const client = new ApiClient(async () => json(410, { detail: 'The link is spent.' }))

    await expect(client.delete('/api/session')).rejects.toEqual(
      new ApiError(410, 'The link is spent.'),
    )
  })

  it('says the service cannot be reached, but keeps a cancel as a cancel', async () => {
    const offline = new ApiClient(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(offline.get('/api/jobs')).rejects.toMatchObject({
      status: 0,
      message: 'Cannot reach NVC Maps. Check your internet connection.',
    })

    const controller = new AbortController()
    controller.abort()
    const aborted = new DOMException('Aborted', 'AbortError')
    const cancelled = new ApiClient(async () => {
      throw aborted
    })
    await expect(cancelled.get('/api/jobs', controller.signal)).rejects.toBe(aborted)
  })

  it('reads an optional file as null when it is missing or broken', async () => {
    await expect(new ApiClient(async () => json(404, {})).getOptional('/f')).resolves.toBeNull()
    // Any other failure is thrown, so the screen can offer to try again.
    await expect(
      new ApiClient(async () => json(503, { detail: 'Busy' })).getOptional('/f'),
    ).rejects.toEqual(new ApiError(503, 'Busy'))
    await expect(
      new ApiClient(async () => new Response('not json')).getOptional('/f'),
    ).resolves.toBeNull()
    await expect(new ApiClient(async () => json(200, { a: 1 })).getOptional('/f')).resolves.toEqual(
      {
        a: 1,
      },
    )
  })
})

/** XMLHttpRequest of a test: the test decides when and how the upload ends. */
class FakeUpload {
  static last: FakeUpload
  readonly upload = { addEventListener: vi.fn() }
  readonly listeners = new Map<string, () => void>()
  open = vi.fn()
  send = vi.fn()
  status = 0
  responseText = ''

  constructor() {
    FakeUpload.last = this
  }

  addEventListener(event: string, listener: () => void) {
    this.listeners.set(event, listener)
  }

  progress(event: { lengthComputable: boolean; loaded: number; total: number }) {
    const [, listener] = this.upload.addEventListener.mock.calls[0] as [
      string,
      (e: unknown) => void,
    ]
    listener(event)
  }

  answer(status: number, body: unknown) {
    this.status = status
    this.responseText = JSON.stringify(body)
    this.listeners.get('load')?.()
  }
}

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('builds the addresses of map files with the job id escaped', () => {
    expect(api.jobs.fileUrl('job_1/x', 'map.glb')).toBe('/api/jobs/job_1%2Fx/files/map.glb')
  })

  it('calls the service at the address of each resource', async () => {
    const send = vi.fn<(path: string, init?: RequestInit) => Promise<Response>>(async () =>
      json(200, {}),
    )
    vi.stubGlobal('fetch', send)
    const called = () => {
      const [path, init] = send.mock.calls.at(-1) ?? []
      return [init?.method ?? 'GET', path, init?.body ?? null]
    }

    await api.session.get()
    expect(called()).toEqual(['GET', '/api/session', null])
    await api.session.redeemTeamLink('t0ken')
    expect(called()).toEqual(['POST', '/api/auth/redeem', '{"token":"t0ken"}'])
    await api.jobs.list(null)
    expect(called()).toEqual(['GET', '/api/jobs', null])
    await api.jobs.list('running')
    expect(called()).toEqual(['GET', '/api/jobs?status=running', null])
    await api.jobs.get('job 1')
    expect(called()).toEqual(['GET', '/api/jobs/job%201', null])
    await api.jobs.captureFrame('job_1')
    expect(called()).toEqual(['GET', '/api/jobs/job_1/files/frame.json', null])
    await api.samples.list()
    expect(called()).toEqual(['GET', '/api/samples', null])
    await api.samples.build(7)
    expect(called()).toEqual(['POST', '/api/samples/7/build', '{}'])
    await api.pairing.start()
    expect(called()).toEqual(['POST', '/api/pairings', '{}'])
    await api.pairing.claim()
    expect(called()).toEqual(['POST', '/api/pairings/claim', '{}'])

    send.mockResolvedValueOnce(new Response(null, { status: 204 }))
    await api.session.end()
    expect(called()).toEqual(['DELETE', '/api/session', null])
  })

  describe('upload', () => {
    const file = new File(['zip'], 'capture.zip')
    const start = (onProgress = vi.fn()) => {
      vi.stubGlobal('XMLHttpRequest', FakeUpload)
      const sent = api.jobs.upload(file, '2026-11-26', onProgress)
      return { sent, request: FakeUpload.last, onProgress }
    }

    it('sends the file as the form field the service reads and reports progress', async () => {
      const { sent, request, onProgress } = start()

      expect(request.open).toHaveBeenCalledWith('POST', '/api/jobs')
      const form = request.send.mock.calls[0]?.[0] as FormData
      expect((form.get('bundle') as File).name).toBe('capture.zip')
      expect(form.get('terms')).toBe('2026-11-26')

      request.progress({ lengthComputable: false, loaded: 1, total: 0 })
      expect(onProgress).not.toHaveBeenCalled()
      request.progress({ lengthComputable: true, loaded: 25, total: 100 })
      expect(onProgress).toHaveBeenCalledWith(0.25)

      request.answer(201, { id: 'job_9', status: 'queued' })
      await expect(sent).resolves.toEqual({ id: 'job_9', status: 'queued' })
    })

    it('fails with the words of the service when the capture is rejected', async () => {
      const { sent, request } = start()

      request.answer(400, { detail: { message: 'The capture is missing: camera poses.' } })

      await expect(sent).rejects.toEqual(new ApiError(400, 'The capture is missing: camera poses.'))
    })

    it('says the connection dropped when the upload breaks', async () => {
      const { sent, request } = start()

      request.listeners.get('error')?.()

      await expect(sent).rejects.toMatchObject({
        status: 0,
        message: 'The connection dropped. Send the capture again.',
      })
    })
  })
})
