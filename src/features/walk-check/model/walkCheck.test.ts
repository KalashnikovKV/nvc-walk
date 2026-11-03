import { describe, expect, it } from 'vitest'
import { walkVerdict, WalkTracker, type MapFootprint } from './walkCheck'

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

describe('walkVerdict', () => {
  const base = { grounded: true, groundedFor: 6, fell: false, crossed: false }

  it('stays silent before 5 seconds', () => {
    expect(walkVerdict({ ...base, groundedFor: 4 })).toBeNull()
  })

  it('asks to cross, then passes', () => {
    expect(walkVerdict(base)?.tone).toBe('info')
    expect(walkVerdict({ ...base, crossed: true })?.tone).toBe('success')
  })

  it('fails on a fall whatever else happened', () => {
    expect(walkVerdict({ ...base, crossed: true, fell: true })?.tone).toBe('error')
  })
})
