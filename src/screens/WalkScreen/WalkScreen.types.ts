import type { ReactNode } from 'react'
import type { CaptureCamera, WalkState, WalkStep } from '@/data'
import type { Stick } from '@/data/scene'

export type WalkCheckProps = {
  jobId: string
  /** Shown at the top of the side panel: the comparison with the capture photo. */
  capture?: ReactNode
}

export type WalkHudProps = { state: WalkState }

export type JoystickProps = { stick: Stick }

export type WalkStepsProps = { steps: WalkStep[] }

export type CaptureCompareProps = { jobId: string }

/** What the capture panel shows: the phone's photo or the map drawn from the same camera. */
export const CompareMode = {
  Photo: 'photo',
  Map: 'map',
} as const

export type CompareMode = (typeof CompareMode)[keyof typeof CompareMode]

export type MapFromCaptureProps = { jobId: string; camera: CaptureCamera; hidden: boolean }
