import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, Route, RouterProvider, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type * as Utils from '@/utils'
import { api, ApiError, queryKeys, type Pairing } from '@/data'
import { PAIRING_POLL_MS } from '@/res'
import { ErrorScreen } from '@/screens/ErrorScreen'
import { PairingPanel } from '@/screens/SignInScreen/PairingPanel'
import { SignInScreen } from '@/screens/SignInScreen'
import { TeamLinkScreen } from '@/screens/TeamLinkScreen'
import { logger, reloadPage } from '@/utils'
import { renderApp, renderWithProviders, testQueryClient, session } from '../helpers'

vi.mock('qrcode', () => ({
  default: { toDataURL: vi.fn(async (text: string) => `data:image/png;qr=${text}`) },
}))

vi.mock('@/utils', async (original) => ({
  ...(await original<typeof Utils>()),
  reloadPage: vi.fn(),
}))

const pairing: Pairing = {
  code: 'ABCD2345',
  qr: 'nvcmaps://pair?s=ABCD2345',
  expires_at: '2026-11-16T12:02:00Z',
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('PairingPanel', () => {
  it('shows the QR code, the code to type and the time left, then the approval', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-16T12:00:30Z'))
    vi.spyOn(api.pairing, 'start').mockResolvedValue(pairing)
    vi.spyOn(api.pairing, 'claim')
      .mockResolvedValueOnce({ status: 'pending' })
      .mockResolvedValue({ status: 'connected' })
    const onConnected = vi.fn()

    render(<PairingPanel onConnected={onConnected} />)
    expect(screen.getByRole('status')).toHaveTextContent('Preparing a code…')

    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByRole('img')).toHaveAttribute(
      'src',
      'data:image/png;qr=nvcmaps://pair?s=ABCD2345',
    )
    expect(screen.getByLabelText('Code A B C D 2 3 4 5')).toHaveTextContent('ABCD2345')
    expect(screen.getByRole('status')).toHaveTextContent('A new code appears in 1:30.')

    await act(() => vi.advanceTimersByTimeAsync(PAIRING_POLL_MS))
    expect(screen.getByRole('status')).toHaveTextContent('A new code appears in 1:28.')

    await act(() => vi.advanceTimersByTimeAsync(PAIRING_POLL_MS))
    expect(screen.getByRole('status')).toHaveTextContent('Connected. Opening your maps…')
    expect(onConnected).toHaveBeenCalledTimes(1)
  })

  it('never shows a negative time, and offers to try again after a failure', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-16T12:05:00Z'))
    vi.spyOn(logger, 'error').mockImplementation(() => {})
    vi.spyOn(api.pairing, 'start')
      .mockRejectedValueOnce(new ApiError(0, 'Cannot reach NVC Maps.'))
      .mockResolvedValue(pairing)
    vi.spyOn(api.pairing, 'claim').mockResolvedValue({ status: 'pending' })

    render(<PairingPanel onConnected={vi.fn()} />)
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach NVC Maps.')

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByRole('status')).toHaveTextContent('A new code appears in 0:00.')
  })
})

describe('SignInScreen', () => {
  const signedOut = () =>
    vi.spyOn(api.session, 'get').mockRejectedValue(new ApiError(401, 'Not signed in.'))

  it('explains the sign-in and opens My maps once the phone approves', async () => {
    const whoAmI = signedOut()
    vi.spyOn(api.pairing, 'start').mockResolvedValue(pairing)
    vi.spyOn(api.pairing, 'claim').mockResolvedValue({ status: 'connected' })
    vi.spyOn(api.jobs, 'list').mockResolvedValue([])
    vi.useFakeTimers({ shouldAdvanceTime: true })

    const { router } = renderApp('/login')
    expect(await screen.findByRole('heading', { name: 'Sign in to NVC Maps' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(await screen.findByLabelText('Code A B C D 2 3 4 5')).toBeInTheDocument()

    whoAmI.mockResolvedValue(session('device'))
    await act(() => vi.advanceTimersByTimeAsync(PAIRING_POLL_MS))

    await waitFor(() => expect(router.state.location.pathname).toBe('/maps'))
    expect(await screen.findByRole('heading', { name: 'My maps' })).toBeInTheDocument()
  })

  it('asks for no code before it knows whether the browser is signed in', () => {
    vi.spyOn(api.session, 'get').mockReturnValue(new Promise(() => {}))
    const start = vi.spyOn(api.pairing, 'start')

    renderWithProviders(<SignInScreen />, '/login')

    expect(screen.getByRole('status')).toHaveTextContent('Checking your sign-in…')
    expect(screen.queryByRole('heading', { name: 'Sign in to NVC Maps' })).not.toBeInTheDocument()
    expect(start).not.toHaveBeenCalled()
  })

  it('says a reviewer link no longer works', async () => {
    signedOut()
    vi.spyOn(api.pairing, 'start').mockReturnValue(new Promise(() => {}))

    renderWithProviders(<SignInScreen />, '/login?link=expired')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This reviewer link no longer works.',
    )
  })

  it('sends a browser that is already signed in to My maps', () => {
    const client = testQueryClient()
    client.setQueryData(queryKeys.session, session('device'))

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<SignInScreen />} />
        <Route path="/maps" element={<p>Maps</p>} />
      </Routes>,
      '/login',
      client,
    )

    expect(screen.getByText('Maps')).toBeInTheDocument()
  })
})

describe('TeamLinkScreen', () => {
  const signedOut = () =>
    vi.spyOn(api.session, 'get').mockRejectedValue(new ApiError(401, 'Not signed in.'))

  it('signs in only on Continue, then opens My maps', async () => {
    const whoAmI = signedOut()
    const redeem = vi.spyOn(api.session, 'redeemTeamLink').mockImplementation(async () => {
      whoAmI.mockResolvedValue(session('reference'))
    })
    vi.spyOn(api.jobs, 'list').mockResolvedValue([])

    const { router } = renderApp('/auth/t0ken')
    const proceed = await screen.findByRole('button', { name: 'Continue' })
    expect(redeem).not.toHaveBeenCalled()

    fireEvent.click(proceed)

    await waitFor(() => expect(router.state.location.pathname).toBe('/maps'))
    expect(redeem).toHaveBeenCalledWith('t0ken')
  })

  it('forgets what the previous session had loaded once the link signs in', async () => {
    const whoAmI = signedOut()
    vi.spyOn(api.session, 'redeemTeamLink').mockImplementation(async () => {
      whoAmI.mockResolvedValue(session('reference'))
    })
    vi.spyOn(api.jobs, 'list').mockResolvedValue([])
    const client = testQueryClient()
    client.setQueryData(['left', 'from', 'before'], 'old maps')

    const { router } = renderApp('/auth/t0ken', client)
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/maps'))
    expect(client.getQueryData(['left', 'from', 'before'])).toBeUndefined()
  })

  it('says a spent link is spent and does not offer it again', async () => {
    signedOut()
    vi.spyOn(logger, 'error').mockImplementation(() => {})
    vi.spyOn(api.session, 'redeemTeamLink').mockRejectedValue(new ApiError(410, 'Gone'))

    renderApp('/auth/t0ken')
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))

    expect(await screen.findByText(/already been used or has expired/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Reload page' })).not.toBeInTheDocument()
  })

  it('shows any other failure with a way out', async () => {
    signedOut()
    vi.spyOn(logger, 'error').mockImplementation(() => {})
    vi.spyOn(api.session, 'redeemTeamLink').mockRejectedValue(
      new ApiError(429, 'Too many requests. Try again in a few minutes.'),
    )

    renderApp('/auth/t0ken')
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))

    expect(
      await screen.findByText('Too many requests. Try again in a few minutes.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled()
  })

  it('goes to sign-in when the address has no token', () => {
    renderWithProviders(
      <Routes>
        <Route path="/auth" element={<TeamLinkScreen />} />
        <Route path="/login" element={<p>Sign-in page</p>} />
      </Routes>,
      '/auth',
    )

    expect(screen.getByText('Sign-in page')).toBeInTheDocument()
  })
})

describe('ErrorScreen', () => {
  const renderBroken = (fail: () => never) => {
    const router = createMemoryRouter(
      [
        {
          path: '/',
          loader: fail,
          element: <p>Never shown</p>,
          errorElement: <ErrorScreen />,
          hydrateFallbackElement: <p>…</p>,
        },
      ],
      { initialEntries: ['/'] },
    )
    render(<RouterProvider router={router} />)
  }

  it('offers both ways out of a screen that broke, and logs why', async () => {
    const log = vi.spyOn(logger, 'error').mockImplementation(() => {})
    const error = new Error('render failed')
    renderBroken(() => {
      throw error
    })

    expect(
      await screen.findByRole('heading', { name: 'This page could not be shown' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(log).toHaveBeenCalledWith('A screen could not be shown', error)
    expect(screen.getByRole('link', { name: 'Go to my maps' })).toHaveAttribute('href', '/maps')

    fireEvent.click(screen.getByRole('button', { name: 'Reload page' }))
    expect(reloadPage).toHaveBeenCalled()
  })
})
