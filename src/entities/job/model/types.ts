import type { ApiSchemas } from '@/shared/api'

export type Job = ApiSchemas['schemas']['Job']
export type JobStatus = Job['status']
export type JobMetrics = ApiSchemas['schemas']['Metrics']

export type PackageFile =
  | 'map.glb'
  | 'collision.glb'
  | 'manifest.json'
  | 'bounds.json'
  | 'report.json'
  | 'frame.jpg'
  | 'frame.json'
  | 'package.zip'
