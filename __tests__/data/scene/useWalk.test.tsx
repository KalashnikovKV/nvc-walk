import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { WalkProgress, WalkSource } from '@/data'
import { createStick, useWalk } from '@/data/scene'
import { createWalk, type Walk } from '@/data/scene/createWalk'
import { logger } from '@/utils'

vi.mock('@/data/scene/createWalk', () => ({ createWalk: vi.fn() }))

type Options = Parameters<typeof createWalk>[2]

/** A walk whose loading the test finishes by hand. */
function pendingWalk() {
  const walk: Walk = { setHeight: vi.fn(), dispose: vi.fn() }
  let options: Options | undefined
  let finish: { resolve: (walk: Walk) => void; reject: (error: unknown) => void } | undefined
  vi.mocked(createWalk).mockImplementationOnce((_canvas, _source, given) => {
    options = given
    return new Promise<Walk>((resolve, reject) => {
      finish = { resolve, reject }
    })
  })
  return {
    walk,
    loaded: () => act(async () => finish?.resolve(walk)),
    failed: (error: unknown) => act(async () => finish?.reject(error)),
    progress: (next: WalkProgress) => act(() => options?.onProgress(next)),
    get options() {
      return options
    },
  }
}

const canvasRef = { current: document.createElement('canvas') }
const source: WalkSource = { mapUrl: '/map.glb', collisionUrl: '/collision.glb' }
const stick = createStick()
const standing: WalkProgress = { grounded: true, groundedFor: 1, fell: false, crossed: false }

afterEach(() => {
  vi.restoreAllMocks()
  vi.mocked(createWalk).mockReset()
})

describe('useWalk', () => {
  it('loads the walk, reports its progress and resizes the character in place', async () => {
    const pending = pendingWalk()
    const { result, rerender, unmount } = renderHook(
      ({ height }) => useWalk(canvasRef, source, height, stick),
      { initialProps: { height: 0.11 } },
    )

    expect(result.current).toEqual({ status: 'loading' })
    expect(pending.options?.heightM).toBe(0.11)
    expect(pending.options?.stick).toBe(stick)

    await pending.loaded()
    expect(result.current).toEqual({ status: 'ready', progress: null })

    pending.progress(standing)
    expect(result.current).toEqual({ status: 'ready', progress: standing })

    rerender({ height: 0.2 })
    expect(pending.walk.setHeight).toHaveBeenLastCalledWith(0.2)
    expect(createWalk).toHaveBeenCalledTimes(1)

    unmount()
    expect(pending.walk.dispose).toHaveBeenCalledTimes(1)
  })

  it('says the map did not load, and logs why', async () => {
    const log = vi.spyOn(logger, 'error').mockImplementation(() => {})
    const pending = pendingWalk()
    const { result } = renderHook(() => useWalk(canvasRef, source, 0.11, stick))

    const error = new Error('404')
    await pending.failed(error)

    expect(result.current).toEqual({ status: 'error' })
    expect(log).toHaveBeenCalledWith('The walk did not load', error)
  })

  it('frees a walk that finished loading after the page was left, and stays quiet', async () => {
    const log = vi.spyOn(logger, 'error').mockImplementation(() => {})
    const late = pendingWalk()
    const first = renderHook(() => useWalk(canvasRef, source, 0.11, stick))
    first.unmount()
    await late.loaded()
    expect(late.walk.dispose).toHaveBeenCalledTimes(1)

    const broken = pendingWalk()
    const second = renderHook(() => useWalk(canvasRef, source, 0.11, stick))
    second.unmount()
    await broken.failed(new Error('aborted'))
    expect(log).not.toHaveBeenCalled()
  })

  it('applies a height chosen while the map was loading, and only then', async () => {
    const first = pendingWalk()
    const view = renderHook(({ height }) => useWalk(canvasRef, source, height, stick), {
      initialProps: { height: 0.11 },
    })
    view.rerender({ height: 0.2 })
    await first.loaded()
    expect(first.walk.setHeight).toHaveBeenLastCalledWith(0.2)
    view.unmount()

    const second = pendingWalk()
    renderHook(() => useWalk(canvasRef, source, 0.11, stick))
    await second.loaded()
    expect(second.walk.setHeight).not.toHaveBeenCalled()
  })

  it('waits for a canvas', () => {
    renderHook(() => useWalk({ current: null }, source, 0.11, stick))

    expect(createWalk).not.toHaveBeenCalled()
  })
})
