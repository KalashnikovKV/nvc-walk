import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Job } from '@/data'
import { JobOutcome } from '@/screens/MapScreen/JobOutcome'

const job = (overrides: Partial<Job>): Job => ({
  id: 'job_1',
  status: 'queued',
  created_at: '2026-11-03T15:03:07+00:00',
  ...overrides,
})

describe('JobOutcome', () => {
  it('says what each status means for the user', () => {
    const { rerender } = render(<JobOutcome job={job({ status: 'queued' })} />)
    expect(screen.getByRole('status')).toHaveTextContent('Waiting in the queue')

    rerender(<JobOutcome job={job({ status: 'running' })} />)
    expect(screen.getByRole('status')).toHaveTextContent('Building your map')

    rerender(<JobOutcome job={job({ status: 'success', method: 'metric_depth_fusion' })} />)
    expect(screen.getByRole('status')).toHaveTextContent('Built by LiDAR depth fusion')

    rerender(<JobOutcome job={job({ status: 'fail', reason: 'The camera poses are damaged.' })} />)
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The map could not be built. The camera poses are damaged.',
    )
  })
})
