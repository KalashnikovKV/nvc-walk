import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { Job } from '@/data'
import { JobList } from '@/screens/MapsScreen/JobList'

const job = (overrides: Partial<Job>): Job => ({
  id: 'job_1',
  status: 'queued',
  created_at: '2026-11-03T15:03:07+00:00',
  ...overrides,
})

function renderList(jobs: Job[]) {
  render(
    <MemoryRouter>
      <JobList jobs={jobs} />
    </MemoryRouter>,
  )
  return screen.getAllByRole('listitem')
}

describe('JobList', () => {
  it('opens every map the same way, whatever its status', () => {
    const rows = renderList([
      job({ id: 'job_1', status: 'success' }),
      job({ id: 'job_2', status: 'fail' }),
      job({ id: 'job_3', status: 'running' }),
    ])
    expect(rows.map((row) => within(row).getAllByRole('link'))).toHaveLength(3)
    expect(within(rows[0]).getByRole('link')).toHaveAttribute('href', '/maps/job_1')
    expect(within(rows[1]).getByRole('link')).toHaveAttribute('href', '/maps/job_2')
    expect(within(rows[2]).getByText('Building')).toBeInTheDocument()
  })

  it('names a map by its sample label or by the capture time', () => {
    const [sample, own] = renderList([
      job({ label: 'S1 · Pillow on a sofa' }),
      job({ id: 'job_2', label: null }),
    ])
    expect(within(sample).getByText('S1 · Pillow on a sofa')).toBeInTheDocument()
    expect(within(own).getByText(/^Map of /)).toBeInTheDocument()
  })
})
