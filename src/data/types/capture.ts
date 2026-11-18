import type { Matrix4 } from 'three'

/**
 * The camera of the capture photo in map coordinates (frame.json from nvc-service): metres,
 * Y up, the axes of map.glb. It looks along its -Z axis with +Y up, as three.js cameras do.
 */
export type CaptureCamera = {
  width: number
  height: number
  verticalFovDeg: number
  cameraToMap: Matrix4
}
