// @vitest-environment node
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { parseCaptureCamera, toPerspectiveCamera } from '@/data/scene/captureCamera'

// The phone 0.5 m above the map and 0.5 m back along +Z, looking down at the centre at 45°.
const c = Math.SQRT1_2
const FRAME = {
  schema_version: '1.0.0',
  image: 'frame.jpg',
  width: 960,
  height: 1280,
  vertical_fov_deg: 70.9,
  camera_to_map: [
    [1, 0, 0, 0],
    [0, c, c, 0.5],
    [0, -c, c, 0.5],
    [0, 0, 0, 1],
  ],
}

describe('parseCaptureCamera', () => {
  it('reads the camera of the photo', () => {
    const camera = parseCaptureCamera(FRAME)
    expect(camera).not.toBeNull()
    expect([camera?.width, camera?.height, camera?.verticalFovDeg]).toEqual([960, 1280, 70.9])
  })

  it('gives null for an incomplete file', () => {
    expect(parseCaptureCamera({ ...FRAME, camera_to_map: [[1, 0, 0, 0]] })).toBeNull()
    expect(parseCaptureCamera({ ...FRAME, vertical_fov_deg: 'wide' })).toBeNull()
    expect(parseCaptureCamera(null)).toBeNull()
    expect(parseCaptureCamera({ ...FRAME, width: 0 })).toBeNull()
    expect(parseCaptureCamera({ ...FRAME, camera_to_map: 'identity' })).toBeNull()
    expect(
      parseCaptureCamera({
        ...FRAME,
        camera_to_map: [
          [1, 0, 0, 0],
          [0, 1, 0, 0],
          [0, 0, 1, 0],
          [0, 0, 0],
        ],
      }),
    ).toBeNull()
  })
})

describe('toPerspectiveCamera', () => {
  it('stands where the photo was taken and looks the same way', () => {
    const camera = parseCaptureCamera(FRAME)
    if (!camera) throw new Error('frame did not parse')
    const view = toPerspectiveCamera(camera)

    expect(view.position.toArray()).toEqual([0, 0.5, 0.5])
    const forward = view.getWorldDirection(new THREE.Vector3())
    expect(forward.x).toBeCloseTo(0)
    expect(forward.y).toBeCloseTo(-c)
    expect(forward.z).toBeCloseTo(-c)
    expect(view.aspect).toBeCloseTo(0.75)
    expect(view.fov).toBeCloseTo(70.9)
  })
})
