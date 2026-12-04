import {
  PackageFile,
  type Job,
  type JobStatus,
  type Pairing,
  type PairingStatus,
  type SampleCapture,
  type Session,
} from './types'

const FALLBACK_MESSAGE = 'NVC Maps did not answer. Try again in a moment.'
const OFFLINE_MESSAGE = 'Cannot reach NVC Maps. Check your internet connection.'
const UPLOAD_DROPPED_MESSAGE = 'The connection dropped. Send the capture again.'

/** A failed call: the message is for people, the status for the code that decides what next. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Whether an error is the service's answer with this HTTP status (401: no session, 410: gone). */
export const hasStatus = (error: unknown, status: number): boolean =>
  error instanceof ApiError && error.status === status

/** The service answers `{ detail: string }`, or `{ detail: { message } }` for a rejected bundle. */
export async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null)
  const detail = typeof body === 'object' && body !== null && 'detail' in body ? body.detail : null
  if (typeof detail === 'string') return new ApiError(response.status, detail)
  if (typeof detail === 'object' && detail !== null && 'message' in detail) {
    return new ApiError(response.status, String(detail.message))
  }
  return new ApiError(response.status, FALLBACK_MESSAGE)
}

/**
 * HTTP for the browser: same-origin requests that carry the session cookie, JSON in and out,
 * and every failure turned into an ApiError. The transport is injected, so a test hands in a
 * fake fetch instead of patching the global one.
 */
export class ApiClient {
  private readonly send: typeof fetch

  constructor(send: typeof fetch = (input, init) => fetch(input, init)) {
    this.send = send
  }

  get<T>(path: string, signal?: AbortSignal): Promise<T> {
    return this.request<T>(path, { signal })
  }

  /** A file that may not exist: null when it is missing (404) or not valid JSON. Any other
   * failure is thrown, so a passing error can be retried instead of read as "no file". */
  async getOptional<T>(path: string, signal?: AbortSignal): Promise<T | null> {
    const response = await this.fetch(path, { signal })
    if (response.status === 404) return null
    if (!response.ok) throw await toApiError(response)
    return ((await response.json().catch(() => null)) as T | null) ?? null
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    })
  }

  delete(path: string): Promise<void> {
    return this.request<void>(path, { method: 'DELETE' })
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const response = await this.fetch(path, init)
    if (!response.ok) throw await toApiError(response)
    return (response.status === 204 ? undefined : await response.json()) as T
  }

  private async fetch(path: string, init: RequestInit): Promise<Response> {
    try {
      return await this.send(path, { credentials: 'same-origin', ...init })
    } catch (error) {
      if (init.signal?.aborted) throw error
      throw new ApiError(0, OFFLINE_MESSAGE)
    }
  }
}

/** XMLHttpRequest, because fetch cannot report upload progress for a 100 MB capture. */
function sendForm<T>(
  path: string,
  form: FormData,
  onProgress: (share: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', path)
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total)
    })
    request.addEventListener('error', () => reject(new ApiError(0, UPLOAD_DROPPED_MESSAGE)))
    request.addEventListener('load', () => {
      const response = new Response(request.responseText, { status: request.status })
      if (response.ok) resolve(response.json() as Promise<T>)
      else void toApiError(response).then(reject)
    })
    request.send(form)
  })
}

const client = new ApiClient()
const jobPath = (jobId: string) => `/api/jobs/${encodeURIComponent(jobId)}`
const jobFilePath = (jobId: string, file: PackageFile) => `${jobPath(jobId)}/files/${file}`

/** Every call of the web client, grouped by what it works with: a facade over ApiClient. */
export const api = {
  session: {
    get: (signal?: AbortSignal) => client.get<Session>('/api/session', signal),
    end: () => client.delete('/api/session'),
    /** A one-time link from the NVC Maps team (`nvc-service login-link`). */
    redeemTeamLink: (token: string) => client.post<void>('/api/auth/redeem', { token }),
  },
  jobs: {
    list: (status: JobStatus | null, signal?: AbortSignal) =>
      client.get<Job[]>(status ? `/api/jobs?status=${status}` : '/api/jobs', signal),
    get: (jobId: string, signal?: AbortSignal) => client.get<Job>(jobPath(jobId), signal),
    /** `terms` is the version of the capture terms the user accepted (TERMS_VERSION). */
    upload: (file: File, terms: string, onProgress: (share: number) => void) => {
      const form = new FormData()
      form.append('bundle', file)
      form.append('terms', terms)
      return sendForm<Job>('/api/jobs', form, onProgress)
    },
    /** Address of a file of the built map, for <img>, downloads and the 3D loaders. */
    fileUrl: jobFilePath,
    /** frame.json of a build; null for builds made before the service wrote it. */
    captureFrame: (jobId: string, signal?: AbortSignal) =>
      client.getOptional<unknown>(jobFilePath(jobId, PackageFile.CaptureCamera), signal),
  },
  samples: {
    list: (signal?: AbortSignal) => client.get<SampleCapture[]>('/api/samples', signal),
    build: (sampleId: number) => client.post<Job>(`/api/samples/${sampleId}/build`),
  },
  pairing: {
    start: () => client.post<Pairing>('/api/pairings'),
    claim: () => client.post<PairingStatus>('/api/pairings/claim'),
  },
}
