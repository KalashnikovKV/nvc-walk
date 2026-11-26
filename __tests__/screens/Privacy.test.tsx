import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '@/data'
import { renderApp, session } from '../helpers'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('PrivacyScreen', () => {
  it('is open without signing in and says what is kept, for how long and how to delete it', async () => {
    vi.spyOn(api.session, 'get').mockRejectedValue(new ApiError(401, 'You are not signed in.'))

    renderApp('/privacy')

    expect(await screen.findByRole('heading', { name: 'Privacy', level: 1 })).toBeInTheDocument()
    for (const section of [
      'What you send',
      'What is in the frame is up to you',
      'How you are recognised',
      'Where and for how long',
      'How to delete',
    ]) {
      expect(screen.getByRole('heading', { name: section, level: 2 })).toBeInTheDocument()
    }
    expect(screen.getByText(/My maps → ⋯ → Delete from service/)).toBeInTheDocument()
    expect(screen.getByText('2026-11-26')).toHaveAttribute('datetime', '2026-11-26')
  })

  it('is linked from the footer of every page', async () => {
    vi.spyOn(api.session, 'get').mockResolvedValue(session('device'))
    vi.spyOn(api.jobs, 'list').mockResolvedValue([])

    const { router } = renderApp('/maps')
    fireEvent.click(await screen.findByRole('link', { name: 'Privacy' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/privacy'))
    expect(await screen.findByRole('heading', { name: 'Privacy', level: 1 })).toBeInTheDocument()
  })
})
