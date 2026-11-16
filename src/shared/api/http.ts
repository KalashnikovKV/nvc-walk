const FALLBACK_MESSAGE = 'NVC Maps did not answer. Try again in a moment.'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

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

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, { credentials: 'same-origin', ...init })
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new ApiError(0, 'Cannot reach NVC Maps. Check your internet connection.')
  }
  if (!response.ok) throw await toApiError(response)
  return (response.status === 204 ? undefined : await response.json()) as T
}

export const getJson = <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal })

export const postJson = <T>(path: string, body?: unknown) =>
  request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  })

export const deleteJson = (path: string) => request<void>(path, { method: 'DELETE' })
