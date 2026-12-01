import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCoarsePointer } from '@/utils'

/** A media query the test switches, as a browser does when the main pointer changes. */
function pointerQuery(coarse: boolean) {
  const listeners = new Set<() => void>()
  const query = {
    matches: coarse,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }
  const matchMedia = vi.fn(() => query)
  vi.stubGlobal('matchMedia', matchMedia)
  return {
    matchMedia,
    listeners,
    change(next: boolean) {
      query.matches = next
      act(() => listeners.forEach((listener) => listener()))
    },
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('useCoarsePointer', () => {
  it('tells a finger from a mouse and follows a change of the device', () => {
    const pointer = pointerQuery(false)
    const { result, unmount } = renderHook(() => useCoarsePointer())

    expect(result.current).toBe(false)
    expect(pointer.matchMedia).toHaveBeenCalledWith('(pointer: coarse)')

    pointer.change(true)
    expect(result.current).toBe(true)

    unmount()
    expect(pointer.listeners.size).toBe(0)
  })
})
