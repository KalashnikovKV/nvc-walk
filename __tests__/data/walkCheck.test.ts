import { describe, expect, it } from 'vitest'
import type { MapFootprint } from '@/data'
import { walkSteps, walkVerdict, WalkTracker } from '@/data/walkCheck'

const MAP: MapFootprint = { minX: -0.4, maxX: 0.4, minZ: -0.4, maxZ: 0.4, floorY: -0.04 }

const STEP = 0.1

function standFor(tracker: WalkTracker, seconds: number, x = 0) {
  for (let i = 0; i < Math.round(seconds / STEP); i += 1) {
    tracker.update({ x, z: 0, feetY: 0, grounded: true }, STEP)
  }
}

describe('WalkTracker', () => {
  it('counts only grounded time', () => {
    const tracker = new WalkTracker(MAP)
    tracker.update({ x: 0, z: 0, feetY: 0.3, grounded: false }, 1)
    standFor(tracker, 2)
    expect(tracker.current.groundedFor).toBeCloseTo(2, 1)
  })

  it('marks a fall below the floor and stops counting', () => {
    const tracker = new WalkTracker(MAP)
    standFor(tracker, 1)
    tracker.update({ x: 0, z: 0, feetY: -0.2, grounded: false }, 0.1)
    standFor(tracker, 1)
    expect(tracker.current.fell).toBe(true)
    expect(tracker.current.groundedFor).toBeCloseTo(1, 1)
  })

  it('sees a crossing once the walk spans most of the map', () => {
    const tracker = new WalkTracker(MAP)
    standFor(tracker, 0.2, -0.36)
    expect(tracker.current.crossed).toBe(false)
    standFor(tracker, 0.2, 0.36)
    expect(tracker.current.crossed).toBe(true)
  })
})

describe('walkSteps', () => {
  const base = { grounded: true, groundedFor: 0, fell: false, crossed: false }
  const states = (check: Parameters<typeof walkSteps>[0]) => walkSteps(check).map((s) => s.state)

  it('starts with every step open', () => {
    expect(states(null)).toEqual(['todo', 'todo', 'todo'])
    expect(walkSteps(null)[0].detail).toBe('0 of 5 s')
  })

  it('shows standing time until 5 seconds, then closes the step', () => {
    expect(walkSteps({ ...base, groundedFor: 2.34 })[0].detail).toBe('2.3 of 5 s')
    expect(states({ ...base, groundedFor: 6 })).toEqual(['done', 'todo', 'todo'])
  })

  it('closes «hold» only after standing and crossing', () => {
    expect(states({ ...base, crossed: true })).toEqual(['todo', 'done', 'todo'])
    expect(states({ ...base, groundedFor: 6, crossed: true })).toEqual(['done', 'done', 'done'])
  })

  it('fails «hold» on a fall', () => {
    expect(states({ ...base, groundedFor: 6, fell: true })).toEqual(['done', 'todo', 'failed'])
  })
})

describe('walkVerdict', () => {
  const base = { grounded: true, groundedFor: 6, fell: false, crossed: false }

  it('stays silent until the walk is decided', () => {
    expect(walkVerdict({ ...base, groundedFor: 4 })).toBeNull()
    expect(walkVerdict(base)).toBeNull()
  })

  it('passes after standing and crossing', () => {
    expect(walkVerdict({ ...base, crossed: true })?.tone).toBe('success')
  })

  it('fails on a fall whatever else happened', () => {
    expect(walkVerdict({ ...base, crossed: true, fell: true })?.tone).toBe('error')
  })
})
