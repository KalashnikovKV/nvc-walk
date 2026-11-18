import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '@/data'
import { appRoutes } from '@/navigation'
import { session } from '../helpers'
import { routes } from '@/navigation/routes'

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('routes', () => {
  it('builds the links of every screen, with the job id escaped', () => {
    expect(routes.login()).toBe('/login')
    expect(routes.maps()).toBe('/maps')
    expect(routes.map('job_1')).toBe('/maps/job_1')
    expect(routes.mapWalk('a/b')).toBe('/maps/a%2Fb/walk')
  })
})

describe('router', () => {
  it('sends a signed-in browser from the start and from any unknown address to My maps', async () => {
    vi.spyOn(api.session, 'get').mockResolvedValue(session('device'))
    vi.spyOn(api.jobs, 'list').mockResolvedValue([])

    for (const path of ['/', '/jobs/job_1', '/nowhere']) {
      const router = renderAt(path)
      await waitFor(() => expect(router.state.location.pathname).toBe('/maps'))
      expect(await screen.findByRole('heading', { name: 'My maps' })).toBeInTheDocument()
      cleanup()
    }
  })

  it('sends a browser without a session to sign-in', async () => {
    vi.spyOn(api.session, 'get').mockRejectedValue(new ApiError(401, 'You are not signed in.'))
    vi.spyOn(api.pairing, 'start').mockReturnValue(new Promise(() => {}))

    const router = renderAt('/maps/job_1')

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(await screen.findByRole('heading', { name: 'Sign in to NVC Maps' })).toBeInTheDocument()
  })
})
