import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { toPerspectiveCamera, type CaptureCamera } from './captureCamera'

export type CaptureView = { dispose(): void }

/**
 * Draws the visual map from the capture camera, with the photo's field of view and aspect,
 * so the picture can be laid next to the photo. Redraws only when the canvas is resized.
 */
export async function renderFromCapture(
  canvas: HTMLCanvasElement,
  mapUrl: string,
  camera: CaptureCamera,
  signal: AbortSignal,
): Promise<CaptureView> {
  const map = await new GLTFLoader().loadAsync(mapUrl)
  signal.throwIfAborted()

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#141a24')
  scene.add(new THREE.HemisphereLight('#f4f1ea', '#2a3038', 1.1))
  const sun = new THREE.DirectionalLight('#fff6e8', 1.4)
  sun.position.set(0.6, 1.2, 0.4)
  scene.add(sun, map.scene)

  const view = toPerspectiveCamera(camera)
  const draw = () => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    renderer.render(scene, view)
  }
  const observer = new ResizeObserver(draw)
  observer.observe(canvas)
  draw()

  return {
    dispose() {
      observer.disconnect()
      renderer.dispose()
    },
  }
}
