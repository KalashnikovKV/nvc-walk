import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StatusFilter } from '@/screens/MapsScreen/StatusFilter'

describe('StatusFilter', () => {
  it('offers All and every status with the words of the badges', () => {
    const onChange = vi.fn()
    render(<StatusFilter value={null} onChange={onChange} />)

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'All',
      'Queued',
      'Building',
      'Ready',
      'Failed',
    ])
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Building' }))
    expect(onChange).toHaveBeenCalledWith('running')
  })
})
