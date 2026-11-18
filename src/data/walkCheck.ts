import { CROSS_SHARE, FALL_MARGIN_M, STAND_SECONDS } from '@/res'
import {
  WalkStepId,
  WalkStepState,
  WalkVerdictTone,
  type MapFootprint,
  type WalkProgress,
  type WalkSample,
  type WalkStep,
  type WalkVerdict,
} from './types'

type Box = { minX: number; maxX: number; minZ: number; maxZ: number }

/** Acceptance of US-4.1: stand on the collision ≥ 5 s, then cross the map edge to edge. */
export class WalkTracker {
  private progress: WalkProgress = { grounded: false, groundedFor: 0, fell: false, crossed: false }
  private visited: Box | null = null

  constructor(private readonly map: MapFootprint) {}

  update(sample: WalkSample, dt: number): WalkProgress {
    const fell = this.progress.fell || sample.feetY < this.map.floorY - FALL_MARGIN_M
    const standing = sample.grounded && !fell
    // Sliding down a slope still counts as crossing the map; only a fall ends the walk.
    const visited = fell ? null : this.visit(sample.x, sample.z)
    this.progress = {
      grounded: sample.grounded,
      fell,
      groundedFor: this.progress.groundedFor + (standing ? dt : 0),
      crossed: this.progress.crossed || (visited !== null && this.spansMap(visited)),
    }
    return this.progress
  }

  get current(): WalkProgress {
    return this.progress
  }

  private visit(x: number, z: number): Box {
    const v = this.visited
    this.visited = v
      ? {
          minX: Math.min(v.minX, x),
          maxX: Math.max(v.maxX, x),
          minZ: Math.min(v.minZ, z),
          maxZ: Math.max(v.maxZ, z),
        }
      : { minX: x, maxX: x, minZ: z, maxZ: z }
    return this.visited
  }

  private spansMap(v: Box): boolean {
    const { minX, maxX, minZ, maxZ } = this.map
    return (
      v.maxX - v.minX >= (maxX - minX) * CROSS_SHARE ||
      v.maxZ - v.minZ >= (maxZ - minZ) * CROSS_SHARE
    )
  }
}

const seconds = (value: number) => value.toLocaleString('en-GB', { maximumFractionDigits: 1 })

/**
 * The acceptance of US-4.1 as a checklist: each step starts open and closes as the builder
 * walks. «Hold» closes only once the other two are done without a fall; a fall fails it.
 */
export function walkSteps(progress: WalkProgress | null): WalkStep[] {
  const stood = progress ? Math.min(progress.groundedFor, STAND_SECONDS) : 0
  const standDone = stood >= STAND_SECONDS
  const crossDone = Boolean(progress?.crossed)
  const fell = Boolean(progress?.fell)
  return [
    {
      id: WalkStepId.Stand,
      label: `Stand on the map for ${STAND_SECONDS} s`,
      state: standDone ? WalkStepState.Done : WalkStepState.Todo,
      detail: standDone ? undefined : `${seconds(stood)} of ${STAND_SECONDS} s`,
    },
    {
      id: WalkStepId.Cross,
      label: 'Walk across the map from edge to edge',
      state: crossDone ? WalkStepState.Done : WalkStepState.Todo,
    },
    {
      id: WalkStepId.Hold,
      label: 'Do not fall through the surface',
      state: fell
        ? WalkStepState.Failed
        : standDone && crossDone
          ? WalkStepState.Done
          : WalkStepState.Todo,
    },
  ]
}

/** The outcome once the walk is decided; the checklist shows the way there. */
export function walkVerdict(progress: WalkProgress): WalkVerdict | null {
  if (progress.fell) {
    return {
      tone: WalkVerdictTone.Error,
      text: 'The character fell through the surface: this map fails the walk check.',
    }
  }
  if (progress.groundedFor >= STAND_SECONDS && progress.crossed) {
    return {
      tone: WalkVerdictTone.Success,
      text: `Walk check passed: the character stood for ${STAND_SECONDS} s and crossed the map from edge to edge.`,
    }
  }
  return null
}
