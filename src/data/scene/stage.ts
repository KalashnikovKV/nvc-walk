import * as THREE from 'three'

const BACKGROUND = '#141a24'

/** The renderer and lit scene shared by the walk and by the map drawn from the capture camera. */
export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(BACKGROUND)
  scene.add(new THREE.HemisphereLight('#f4f1ea', '#2a3038', 1.1))
  const sun = new THREE.DirectionalLight('#fff6e8', 1.4)
  sun.position.set(0.6, 1.2, 0.4)
  scene.add(sun)

  return { renderer, scene }
}

/** Calls `onResize` with the canvas size now and after every change; returns how to stop. */
export function watchCanvasSize(
  canvas: HTMLCanvasElement,
  onResize: (width: number, height: number) => void,
): () => void {
  const resize = () => onResize(canvas.clientWidth, canvas.clientHeight)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  return () => observer.disconnect()
}
