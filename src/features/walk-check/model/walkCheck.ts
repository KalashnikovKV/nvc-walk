/** Acceptance of US-4.1: stand on the collision ≥ 5 s, then cross the map edge to edge. */

export const STAND_SECONDS = 5
const CROSS_SHARE = 0.85
const FALL_MARGIN_M = 0.02

export type WalkCheck = {
  grounded: boolean
  groundedFor: number
  fell: boolean
  crossed: boolean
}

export type MapFootprint = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  floorY: number
}

export type WalkSample = { x: number; z: number; feetY: number; grounded: boolean }

export class WalkTracker {
  private check: WalkCheck = { grounded: false, groundedFor: 0, fell: false, crossed: false }
  private visited: { minX: number; maxX: number; minZ: number; maxZ: number } | null = null

  constructor(private readonly map: MapFootprint) {}

  update(sample: WalkSample, dt: number): WalkCheck {
    const fell = this.check.fell || sample.feetY < this.map.floorY - FALL_MARGIN_M
    const standing = sample.grounded && !fell
    // Sliding down a slope still counts as crossing the map; only a fall ends the walk.
    if (!fell) this.visit(sample.x, sample.z)
    this.check = {
      grounded: sample.grounded,
      fell,
      groundedFor: this.check.groundedFor + (standing ? dt : 0),
      crossed: this.check.crossed || (!fell && this.spansMap()),
    }
    return this.check
  }

  get current(): WalkCheck {
    return this.check
  }

  private visit(x: number, z: number) {
    const v = this.visited
    this.visited = v
      ? {
          minX: Math.min(v.minX, x),
          maxX: Math.max(v.maxX, x),
          minZ: Math.min(v.minZ, z),
          maxZ: Math.max(v.maxZ, z),
        }
      : { minX: x, maxX: x, minZ: z, maxZ: z }
  }

  private spansMap(): boolean {
    const v = this.visited
    if (!v) return false
    const { minX, maxX, minZ, maxZ } = this.map
    return (
      v.maxX - v.minX >= (maxX - minX) * CROSS_SHARE ||
      v.maxZ - v.minZ >= (maxZ - minZ) * CROSS_SHARE
    )
  }
}

export type WalkStepState = 'todo' | 'done' | 'failed'

export type WalkStep = {
  id: 'stand' | 'cross' | 'hold'
  label: string
  state: WalkStepState
  detail?: string
}

const seconds = (value: number) => value.toLocaleString('en-GB', { maximumFractionDigits: 1 })

/**
 * The acceptance of US-4.1 as a checklist: each step starts open and closes as the builder
 * walks. «Hold» closes only once the other two are done without a fall; a fall fails it.
 */
export function walkSteps(check: WalkCheck | null): WalkStep[] {
  const stood = check ? Math.min(check.groundedFor, STAND_SECONDS) : 0
  const standDone = stood >= STAND_SECONDS
  const crossDone = Boolean(check?.crossed)
  const fell = Boolean(check?.fell)
  return [
    {
      id: 'stand',
      label: `Stand on the map for ${STAND_SECONDS} s`,
      state: standDone ? 'done' : 'todo',
      detail: standDone ? undefined : `${seconds(stood)} of ${STAND_SECONDS} s`,
    },
    {
      id: 'cross',
      label: 'Walk across the map from edge to edge',
      state: crossDone ? 'done' : 'todo',
    },
    {
      id: 'hold',
      label: 'Do not fall through the surface',
      state: fell ? 'failed' : standDone && crossDone ? 'done' : 'todo',
    },
  ]
}

export type WalkVerdict = { tone: 'success' | 'error'; text: string }

/** The outcome once the walk is decided; the checklist shows the way there. */
export function walkVerdict(check: WalkCheck): WalkVerdict | null {
  if (check.fell) {
    return {
      tone: 'error',
      text: 'The character fell through the surface: this map fails the walk check.',
    }
  }
  if (check.groundedFor >= STAND_SECONDS && check.crossed) {
    return {
      tone: 'success',
      text: 'Walk check passed: the character stood for 5 s and crossed the map from edge to edge.',
    }
  }
  return null
}
