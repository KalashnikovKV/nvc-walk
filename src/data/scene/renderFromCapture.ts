import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { CaptureCamera } from '../types'
import { toPerspectiveCamera } from './captureCamera'
import { showMapSurface } from './mapSurface'
import { createStage, watchCanvasSize } from './stage'

type CaptureView = { dispose(): void }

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

  const { renderer, scene, dispose } = createStage(canvas)
  // The renderer exists from here on: if the rest throws, it goes with the error.
  try {
    showMapSurface(map)
    scene.add(map.scene)
    const view = toPerspectiveCamera(camera)
    const stopWatchingSize = watchCanvasSize(canvas, (width, height) => {
      renderer.setSize(width, height, false)
      renderer.render(scene, view)
    })

    return {
      dispose() {
        stopWatchingSize()
        dispose()
      },
    }
  } catch (error) {
    dispose()
    throw error
  }
}
