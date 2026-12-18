import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '@/data'
import { logger } from '@/utils'
import { job, metrics, renderApp, session } from '../helpers'

const signedIn = () => vi.spyOn(api.session, 'get').mockResolvedValue(session('device'))

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('MapScreen', () => {
  it('reports a ready map with its numbers, warnings and the two things to do next', async () => {
    signedIn()
    vi.spyOn(api.jobs, 'get').mockResolvedValue(
      job({ method: 'tsdf', metrics: { ...metrics, warnings: ['The capture is short.'] } }),
    )

    renderApp('/maps/job_1')

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Map of 3 Nov')
    expect(screen.getByText('42,000')).toBeInTheDocument()
    expect(screen.getByText(/20% of the visual mesh/)).toBeInTheDocument()
    expect(screen.getByText('6 MB')).toBeInTheDocument()
    expect(screen.getByText('0.80 × 0.80 m')).toBeInTheDocument()
    expect(screen.getByText(/zone 80 × 80 cm/)).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Build warnings' })).toHaveTextContent(
      'The capture is short.',
    )
    expect(screen.getByRole('link', { name: 'Walk the map' })).toHaveAttribute(
      'href',
      '/maps/job_1/walk',
    )
    expect(screen.getByRole('link', { name: 'Download package (5 files)' })).toHaveAttribute(
      'href',
      '/api/jobs/job_1/files/package.zip',
    )
    expect(screen.getByText('How to open the map in Godot')).toBeInTheDocument()
    // Godot 4.7 imports map.glb without "Use as Albedo": the guide says how to turn it on.
    expect(screen.getByText(/Vertex Color → Use as Albedo/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Refresh' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /My maps/ })).toHaveAttribute('href', '/maps')
  })

  it('shows the zone the sensor measured, and no share for an empty visual mesh', async () => {
    signedIn()
    vi.spyOn(api.jobs, 'get').mockResolvedValue(
      job({
        metrics: { ...metrics, visual_triangles: 0, collision_triangles: 0, zone_m: [1.2, 0.5] },
      }),
    )

    renderApp('/maps/job_1')

    expect(await screen.findByText(/zone 120 × 50 cm/)).toBeInTheDocument()
    expect(screen.getByText(/^— of the visual mesh/)).toBeInTheDocument()
    expect(screen.queryByText(/NaN|Infinity/)).not.toBeInTheDocument()
  })

  it('leaves the zone out while the build has measured nothing', async () => {
    signedIn()
    vi.spyOn(api.jobs, 'get').mockResolvedValue(job({ status: 'queued' }))

    renderApp('/maps/job_1')

    expect(await screen.findByText(/real size from the sensor/)).not.toHaveTextContent('zone')
  })

  it('shows how fresh the status of a building map is and refreshes it on request', async () => {
    signedIn()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const get = vi.spyOn(api.jobs, 'get').mockResolvedValue(job({ status: 'running' }))

    renderApp('/maps/job_1')

    expect(await screen.findByText(/Updated just now/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to my maps' })).toHaveAttribute('href', '/maps')
    expect(screen.queryByRole('link', { name: 'Walk the map' })).not.toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Build warnings' })).not.toBeInTheDocument()

    const calls = get.mock.calls.length
    let answer = () => {}
    get.mockImplementationOnce(
      () => new Promise((resolve) => (answer = () => resolve(job({ status: 'running' })))),
    )
    const refresh = screen.getByRole('button', { name: 'Refresh' })
    await act(async () => {
      fireEvent.click(refresh)
    })
    expect(get.mock.calls.length).toBeGreaterThan(calls)
    expect(refresh).toHaveAttribute('aria-busy', 'true')
    await act(async () => answer())
    expect(refresh).not.toHaveAttribute('aria-busy')
  })

  it('goes to sign-in when the phone has disconnected this computer', async () => {
    const whoAmI = signedIn()
    vi.spyOn(api.pairing, 'start').mockReturnValue(new Promise(() => {}))
    vi.spyOn(api.jobs, 'get').mockImplementation(async () => {
      whoAmI.mockRejectedValue(new ApiError(401, 'Open the sign-in page.'))
      throw new ApiError(401, 'Open the sign-in page.')
    })

    const { router } = renderApp('/maps/job_1')

    expect(await screen.findByRole('heading', { name: 'Sign in to NVC Maps' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('keeps the way back when the session cannot be checked at all', async () => {
    vi.spyOn(logger, 'error').mockImplementation(() => {})
    vi.spyOn(api.session, 'get').mockRejectedValue(new ApiError(500, 'The service failed.'))

    renderApp('/maps/job_1')

    expect(await screen.findByText('The service failed.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument()
  })
})
