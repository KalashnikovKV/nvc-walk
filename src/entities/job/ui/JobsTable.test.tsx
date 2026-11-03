import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { Job } from '../model/types'
import { JobsTable } from './JobsTable'

const job = (overrides: Partial<Job>): Job => ({
  id: 'job_1',
  status: 'queued',
  created_at: '2026-10-27T13:51:07+00:00',
  ...overrides,
})

function renderTable(jobs: Job[]) {
  render(
    <MemoryRouter>
      <JobsTable jobs={jobs} />
    </MemoryRouter>,
  )
  return screen.getAllByRole('row').slice(1)
}

describe('JobsTable', () => {
  it('links a successful job to its report and map', () => {
    const [row] = renderTable([job({ status: 'success', method: 'metric_depth_fusion' })])
    expect(within(row).getByText('готово')).toBeInTheDocument()
    expect(within(row).getByText('слияние глубины LiDAR')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'Отчёт' })).toHaveAttribute('href', '/jobs/job_1')
    expect(within(row).getByRole('link', { name: 'Карта' })).toHaveAttribute(
      'href',
      '/jobs/job_1/view',
    )
  })

  it('offers only the reason for a failed job and hides its method', () => {
    const [row] = renderTable([job({ status: 'fail', method: 'metric_depth_fusion' })])
    expect(within(row).getByRole('link', { name: 'Причина' })).toBeInTheDocument()
    expect(within(row).queryByRole('link', { name: 'Карта' })).not.toBeInTheDocument()
    expect(within(row).queryByText('слияние глубины LiDAR')).not.toBeInTheDocument()
  })

  it('shows the reference label instead of the id', () => {
    const [row] = renderTable([job({ label: 'S1' })])
    expect(within(row).getByText('S1')).toBeInTheDocument()
  })
})
