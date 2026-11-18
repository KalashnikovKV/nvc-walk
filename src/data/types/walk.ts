/** How the walk is going: on the surface, for how long, fallen through, crossed edge to edge. */
export type WalkProgress = {
  grounded: boolean
  groundedFor: number
  fell: boolean
  crossed: boolean
}

/** The floor of the collision mesh: its extent and lowest point, in map metres. */
export type MapFootprint = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  floorY: number
}

/** Where the character is in one physics step. */
export type WalkSample = { x: number; z: number; feetY: number; grounded: boolean }

/** The three checks of a walk: stand still, cross the map, do not fall through. */
export const WalkStepId = {
  Stand: 'stand',
  Cross: 'cross',
  Hold: 'hold',
} as const

export type WalkStepId = (typeof WalkStepId)[keyof typeof WalkStepId]

export const WalkStepState = {
  Todo: 'todo',
  Done: 'done',
  Failed: 'failed',
} as const

export type WalkStepState = (typeof WalkStepState)[keyof typeof WalkStepState]

export type WalkStep = {
  id: WalkStepId
  label: string
  state: WalkStepState
  detail?: string
}

/** The outcome of a decided walk: passed or failed. */
export const WalkVerdictTone = {
  Success: 'success',
  Error: 'error',
} as const

export type WalkVerdictTone = (typeof WalkVerdictTone)[keyof typeof WalkVerdictTone]

export type WalkVerdict = { tone: WalkVerdictTone; text: string }

/** The two meshes of a built map: the one drawn and the one walked on. */
export type WalkSource = { mapUrl: string; collisionUrl: string }

/** Whether the 3D walk is loading, running or could not load. */
export const WalkStatus = {
  Loading: 'loading',
  Ready: 'ready',
  Error: 'error',
} as const

export type WalkStatus = (typeof WalkStatus)[keyof typeof WalkStatus]

export type WalkState =
  | { status: typeof WalkStatus.Loading }
  | { status: typeof WalkStatus.Ready; progress: WalkProgress | null }
  | { status: typeof WalkStatus.Error }
