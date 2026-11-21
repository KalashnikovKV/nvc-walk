import type { CaptureCamera } from './types'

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
  const cameraToMap = rows.flat()
  if (cameraToMap.length !== 16 || !cameraToMap.every(isNumber)) return null
  return { width, height, verticalFovDeg: fov, cameraToMap }
}
