import * as THREE from 'three'
import type { CaptureCamera } from '../types'

/** A three.js camera standing where the photo was taken. */
export function toPerspectiveCamera(camera: CaptureCamera): THREE.PerspectiveCamera {
  const view = new THREE.PerspectiveCamera(camera.verticalFovDeg, camera.width / camera.height)
  view.near = 0.01
  view.far = 20
  view.matrixAutoUpdate = false
  // Matrix4.set takes row-major values, the order frame.json writes them in.
  view.matrix.set(...(camera.cameraToMap as Parameters<THREE.Matrix4['set']>))
  view.matrix.decompose(view.position, view.quaternion, view.scale)
  view.updateMatrixWorld(true)
  view.updateProjectionMatrix()
  return view
}
