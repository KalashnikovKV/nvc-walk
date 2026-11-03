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

export type WalkVerdict = { tone: 'success' | 'error' | 'info'; text: string }

export function walkVerdict(check: WalkCheck): WalkVerdict | null {
  if (check.fell) {
    return { tone: 'error', text: 'Персонаж провалился сквозь опору — карта не проходит проверку.' }
  }
  if (check.groundedFor < STAND_SECONDS) return null
  if (check.crossed) {
    return {
      tone: 'success',
      text: 'Проверка пройдена: персонаж простоял больше 5 с и прошёл карту от края до края.',
    }
  }
  return { tone: 'info', text: 'Стоит больше 5 с. Теперь проведите персонажа от края до края.' }
}
