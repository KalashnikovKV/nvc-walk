import * as THREE from 'three'

/**
 * The camera of the capture photo in map coordinates (frame.json from nvc-service): metres,
 * Y up, the axes of map.glb. It looks along its -Z axis with +Y up, as three.js cameras do.
 */
export type CaptureCamera = {
  width: number
  height: number
  verticalFovDeg: number
  cameraToMap: THREE.Matrix4
}

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

/** Reads frame.json; anything malformed gives null and the photo is shown on its own. */
export function parseCaptureCamera(data: unknown): CaptureCamera | null {
  if (typeof data !== 'object' || data === null) return null
  const {
    width,
    height,
    vertical_fov_deg: fov,
    camera_to_map: rows,
  } = data as Record<string, unknown>
  if (!isNumber(width) || !isNumber(height) || width <= 0 || height <= 0) return null
  if (!isNumber(fov) || fov <= 0 || fov >= 180) return null
  if (!Array.isArray(rows) || rows.length !== 4) return null
  const values = rows.flat()
  if (values.length !== 16 || !values.every(isNumber)) return null
  // Matrix4.set takes row-major values, the order frame.json writes them in.
  const cameraToMap = new THREE.Matrix4().set(...(values as Parameters<THREE.Matrix4['set']>))
  return { width, height, verticalFovDeg: fov, cameraToMap }
}

/** A three.js camera standing where the photo was taken. */
export function toPerspectiveCamera(camera: CaptureCamera): THREE.PerspectiveCamera {
  const view = new THREE.PerspectiveCamera(camera.verticalFovDeg, camera.width / camera.height)
  view.near = 0.01
  view.far = 20
  view.matrixAutoUpdate = false
  view.matrix.copy(camera.cameraToMap)
  view.matrix.decompose(view.position, view.quaternion, view.scale)
  view.updateMatrixWorld(true)
  view.updateProjectionMatrix()
  return view
}
