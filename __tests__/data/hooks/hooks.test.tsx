import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, queryKeys, type Pairing } from '@/data'
import {
  useBuildSample,
  useJob,
  useJobs,
  usePairing,
  useRedeemTeamLink,
  useSamples,
  useSession,
  useSignOut,
  useUploadCapture,
} from '@/data/hooks'
import { JOB_POLL_MS, PAIRING_POLL_MS, TERMS_VERSION } from '@/res'
import { logger } from '@/utils'
import { job, testQueryClient, session } from '../../helpers'

vi.mock('qrcode', () => ({
  default: { toDataURL: vi.fn(async (text: string) => `data:image/png;qr=${text}`) },
}))

function setup() {
  const client = testQueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useJobs and useJob', () => {
  it('ask again every few seconds while a map is being built, and stop when it is done', async () => {
    vi.useFakeTimers()
    const list = vi
      .spyOn(api.jobs, 'list')
      .mockResolvedValueOnce([job({ status: 'running' })])
      .mockResolvedValue([job()])
    const get = vi
      .spyOn(api.jobs, 'get')
      .mockResolvedValueOnce(job({ status: 'queued' }))
      .mockResolvedValue(job())
    const { wrapper } = setup()
    const jobs = renderHook(() => useJobs('running'), { wrapper })
    const one = renderHook(() => useJob('job_1'), { wrapper })

    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(list).toHaveBeenCalledWith('running', expect.any(AbortSignal))
    expect(get).toHaveBeenCalledWith('job_1', expect.any(AbortSignal))

    await act(() => vi.advanceTimersByTimeAsync(JOB_POLL_MS + 50))
    expect([list.mock.calls.length, get.mock.calls.length]).toEqual([2, 2])
    expect(jobs.result.current.data?.[0]?.status).toBe('success')
    expect(one.result.current.data?.status).toBe('success')

    await act(() => vi.advanceTimersByTimeAsync(JOB_POLL_MS * 3))
    expect([list.mock.calls.length, get.mock.calls.length]).toEqual([2, 2])
  })
})

describe('useSamples and useBuildSample', () => {
  it('lists the samples, and a built one is in My maps at once', async () => {
    const sample = { id: 7, label: 'Pillow on a sofa', depth_frames: 120, size_bytes: 1 }
    const list = vi.spyOn(api.samples, 'list').mockResolvedValue([sample])
    vi.spyOn(api.samples, 'build').mockResolvedValue(job({ id: 'job_7', status: 'queued' }))
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const samples = renderHook(() => useSamples(), { wrapper })
    await waitFor(() => expect(samples.result.current.data).toEqual([sample]))

    const build = renderHook(() => useBuildSample(), { wrapper })
    await act(() => build.result.current.mutateAsync(7))

    expect(api.samples.build).toHaveBeenCalledWith(7)
    expect(client.getQueryData(queryKeys.job('job_7'))).toMatchObject({ status: 'queued' })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.samples })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.jobs })
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2))
  })
})

describe('useSession', () => {
  it('gives the session behind the guard and refuses to work outside it', async () => {
    vi.spyOn(api.session, 'get').mockResolvedValue(session('guest'))
    const { client, wrapper } = setup()

    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useSession(), { wrapper })).toThrow(
      'useSession is used outside the session guard',
    )

    client.setQueryData(queryKeys.session, session('guest'))
    expect(renderHook(() => useSession(), { wrapper }).result.current).toEqual(session('guest'))
  })
})

describe('useSignOut', () => {
  it('ends the session and forgets everything that was loaded', async () => {
    vi.spyOn(api.session, 'end').mockResolvedValue()
    const { client, wrapper } = setup()
    client.setQueryData(queryKeys.job('job_1'), job())

    const { result } = renderHook(() => useSignOut(), { wrapper })
    await act(() => result.current.mutateAsync())

    expect(api.session.end).toHaveBeenCalled()
    expect(client.getQueryData(queryKeys.job('job_1'))).toBeUndefined()
  })
})

describe('useRedeemTeamLink', () => {
  it('trades the link for a session and asks who is signed in now', async () => {
    vi.spyOn(api.session, 'redeemTeamLink').mockResolvedValue()
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const { result } = renderHook(() => useRedeemTeamLink(), { wrapper })
    await act(() => result.current.mutateAsync('t0ken'))

    expect(api.session.redeemTeamLink).toHaveBeenCalledWith('t0ken')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.session })
  })
})

describe('useUploadCapture', () => {
  it('sends the file with progress, and the new map is known at once', async () => {
    const file = new File(['zip'], 'capture.zip')
    vi.spyOn(api.jobs, 'upload').mockImplementation(async (_file, _terms, onProgress) => {
      onProgress(0.5)
      return job({ id: 'job_9', status: 'queued' })
    })
    const { client, wrapper } = setup()
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const { result } = renderHook(() => useUploadCapture(), { wrapper })
    await act(() => result.current.mutateAsync(file))

    expect(api.jobs.upload).toHaveBeenCalledWith(file, TERMS_VERSION, expect.any(Function))
    expect(result.current.progress).toBe(0.5)
    expect(client.getQueryData(queryKeys.job('job_9'))).toMatchObject({ id: 'job_9' })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.jobs })
  })
})

describe('usePairing', () => {
  const pairing: Pairing = {
    code: 'ABCD2345',
    qr: 'nvcmaps://pair?s=ABCD2345',
    expires_at: '2026-11-16T12:02:00Z',
  }

  it('shows a code drawn as a QR image and reports the approval of the phone', async () => {
    vi.useFakeTimers()
    vi.spyOn(api.pairing, 'start').mockResolvedValue(pairing)
    vi.spyOn(api.pairing, 'claim').mockResolvedValue({ status: 'connected' })
    const onConnected = vi.fn()

    const { result } = renderHook(() => usePairing(onConnected))
    expect(result.current.state).toEqual({ kind: 'starting' })

    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(result.current.state).toMatchObject({
      kind: 'waiting',
      code: 'ABCD2345',
      qrImage: 'data:image/png;qr=nvcmaps://pair?s=ABCD2345',
    })

    await act(() => vi.advanceTimersByTimeAsync(PAIRING_POLL_MS))
    expect(result.current.state).toEqual({ kind: 'connected' })
    expect(onConnected).toHaveBeenCalledTimes(1)
  })

  it('starts over after an error, and stops asking when the page is left', async () => {
    vi.useFakeTimers()
    vi.spyOn(logger, 'error').mockImplementation(() => {})
    const start = vi
      .spyOn(api.pairing, 'start')
      .mockRejectedValueOnce(new ApiError(0, 'Cannot reach NVC Maps.'))
      .mockResolvedValue(pairing)
    const claim = vi.spyOn(api.pairing, 'claim').mockResolvedValue({ status: 'pending' })

    const { result, unmount } = renderHook(() => usePairing(vi.fn()))
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(result.current.state).toMatchObject({ kind: 'error' })

    act(() => result.current.retry())
    expect(result.current.state).toEqual({ kind: 'starting' })
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(result.current.state).toMatchObject({ kind: 'waiting' })
    expect(start).toHaveBeenCalledTimes(2)

    unmount()
    await vi.advanceTimersByTimeAsync(PAIRING_POLL_MS * 3)
    expect(claim).not.toHaveBeenCalled()
  })
})
