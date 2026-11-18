import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useNow } from '@/data/hooks'

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-16T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renews the time every interval', () => {
    const { result } = renderHook(() => useNow(1000))
    const start = result.current

    act(() => {
      vi.advanceTimersByTime(3000)
    })

    expect(result.current - start).toBe(3000)
  })

  it('does not tick while disabled', () => {
    const { result } = renderHook(() => useNow(1000, false))
    const start = result.current

    act(() => {
      vi.advanceTimersByTime(5000)
    })

    expect(result.current).toBe(start)
  })
})
