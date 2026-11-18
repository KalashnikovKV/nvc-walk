// @vitest-environment node
import { MutationObserver, QueryObserver, type QueryClient } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, createQueryClient, mutationKeys, queryKeys } from '@/data'
import { logger } from '@/utils'

const unauthorized = new ApiError(401, 'Open the sign-in page.')

/** Runs a query once, as a mounted screen would, and waits for its failure. */
async function failQuery(client: QueryClient, queryKey: readonly unknown[], error: unknown) {
  await client
    .fetchQuery({ queryKey, queryFn: () => Promise.reject(error), retry: false })
    .catch(() => {})
}

describe('createQueryClient', () => {
  let log: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    log = vi.spyOn(logger, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('retries network errors and 5xx twice, never a 4xx', () => {
    const retry = createQueryClient().getDefaultOptions().queries?.retry as (
      count: number,
      error: Error,
    ) => boolean

    expect(retry(0, new ApiError(404, 'gone'))).toBe(false)
    expect(retry(0, new ApiError(503, 'busy'))).toBe(true)
    expect(retry(1, new ApiError(0, 'offline'))).toBe(true)
    expect(retry(2, new ApiError(503, 'busy'))).toBe(false)
    expect(retry(0, new Error('unknown'))).toBe(true)
  })

  it('asks for the session again when any request answers 401', async () => {
    const client = createQueryClient()
    const session = vi.fn().mockResolvedValue({ kind: 'device', can_upload: true })
    const observer = new QueryObserver(client, {
      queryKey: queryKeys.session,
      queryFn: session,
      staleTime: Infinity,
    })
    const stop = observer.subscribe(() => {})
    await vi.waitFor(() => expect(session).toHaveBeenCalledTimes(1))

    await failQuery(client, queryKeys.job('job_1'), unauthorized)

    await vi.waitFor(() => expect(session).toHaveBeenCalledTimes(2))
    expect(log).not.toHaveBeenCalled()
    stop()
  })

  it('leaves the session alone when the session itself answers 401', async () => {
    const client = createQueryClient()
    const reset = vi.spyOn(client, 'resetQueries')

    await failQuery(client, queryKeys.session, unauthorized)

    expect(reset).not.toHaveBeenCalled()
    expect(log).not.toHaveBeenCalled()
  })

  it('logs any other failed query with its key', async () => {
    const client = createQueryClient()
    const error = new ApiError(500, 'The build service failed.')

    await failQuery(client, queryKeys.job('job_1'), error)

    expect(log).toHaveBeenCalledWith('Request ["jobs","detail","job_1"] failed', error)
  })

  it('applies the same policy to actions', async () => {
    const client = createQueryClient()
    const reset = vi.spyOn(client, 'resetQueries')
    const act = (mutationKey: readonly unknown[] | undefined, error: unknown) =>
      new MutationObserver(client, { mutationKey, mutationFn: () => Promise.reject(error) })
        .mutate()
        .catch(() => {})

    const dropped = new ApiError(0, 'The connection dropped.')
    await act(mutationKeys.upload, dropped)
    expect(log).toHaveBeenCalledWith('Request ["uploadCapture"] failed', dropped)

    await act(undefined, dropped)
    expect(log).toHaveBeenLastCalledWith('Request "without a key" failed', dropped)

    await act(mutationKeys.signOut, unauthorized)
    expect(reset).toHaveBeenCalledWith({ queryKey: queryKeys.session })
  })
})
