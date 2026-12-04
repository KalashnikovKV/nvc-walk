import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { JobGate } from '@/components'
import { api, ApiError, type Job } from '@/data'

const job: Job = { id: 'job_1', status: 'success', created_at: '2026-11-03T15:03:07+00:00' }

function renderGate() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <JobGate jobId="job_1">{({ job: loaded }) => <p>Map {loaded.id}</p>}</JobGate>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return client
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('JobGate', () => {
  it('says the map is loading, then draws the screen with it', async () => {
    vi.spyOn(api.jobs, 'get').mockResolvedValue(job)
    renderGate()

    expect(screen.getByRole('status')).toHaveTextContent('Loading the map…')
    expect(await screen.findByText('Map job_1')).toBeInTheDocument()
  })

  it('keeps the way back to My maps and a retry after an error', async () => {
    const get = vi
      .spyOn(api.jobs, 'get')
      .mockRejectedValueOnce(new ApiError(404, 'This map was not found.'))
      .mockResolvedValueOnce(job)
    renderGate()

    expect(await screen.findByText('This map was not found.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /My maps/ })).toHaveAttribute('href', '/maps')

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Map job_1')).toBeInTheDocument()
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('keeps a drawn screen when a later refresh fails', async () => {
    const get = vi
      .spyOn(api.jobs, 'get')
      .mockResolvedValueOnce(job)
      .mockRejectedValueOnce(new ApiError(0, 'Cannot reach NVC Maps.'))
    const client = renderGate()
    expect(await screen.findByText('Map job_1')).toBeInTheDocument()

    await act(async () => {
      await client.refetchQueries()
    })

    expect(get).toHaveBeenCalledTimes(2)
    expect(screen.getByText('Map job_1')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  })
})
