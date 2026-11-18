import type { components } from './schema'

type Schemas = components['schemas']

export type Job = Schemas['Job']
export type JobMetrics = Schemas['Metrics']
export type Session = Schemas['Session']
export type SampleCapture = Schemas['SampleCapture']
export type Pairing = Schemas['Pairing']
export type PairingStatus = Schemas['PairingStatus']

/** Build status of a job, the same four as on the phone. */
export const JobStatus = {
  Queued: 'queued',
  Running: 'running',
  Success: 'success',
  Fail: 'fail',
} as const satisfies Record<string, Job['status']>

export type JobStatus = (typeof JobStatus)[keyof typeof JobStatus]

/** Who a browser session belongs to: a phone, the service team's reference, or a reviewer. */
export const SessionKind = {
  Device: 'device',
  Reference: 'reference',
  Guest: 'guest',
} as const satisfies Record<string, Session['kind']>

export type SessionKind = (typeof SessionKind)[keyof typeof SessionKind]

/** The service's answer to "has the phone approved this computer?". */
export const PairingClaim = {
  Pending: 'pending',
  Expired: 'expired',
  Connected: 'connected',
} as const satisfies Record<string, PairingStatus['status']>

export type PairingClaim = (typeof PairingClaim)[keyof typeof PairingClaim]

/** The files of a built map that the service serves under /api/jobs/{id}/files/. */
export const PackageFile = {
  Map: 'map.glb',
  Collision: 'collision.glb',
  Manifest: 'manifest.json',
  Bounds: 'bounds.json',
  Report: 'report.json',
  CapturePhoto: 'frame.jpg',
  CaptureCamera: 'frame.json',
  Package: 'package.zip',
} as const

export type PackageFile = (typeof PackageFile)[keyof typeof PackageFile]
