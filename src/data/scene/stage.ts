import * as THREE from 'three'

const BACKGROUND = '#141a24'

/** Frees what a mesh holds on the GPU: its geometry, and its materials with their textures. */
function disposeMesh(node: THREE.Object3D) {
  if (!(node instanceof THREE.Mesh)) return
  ;(node.geometry as THREE.BufferGeometry).dispose()
  const materials = Array.isArray(node.material) ? node.material : [node.material]
  for (const material of materials as THREE.Material[]) {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) value.dispose()
    }
    material.dispose()
  }
}

/** The renderer and lit scene shared by the walk and by the map drawn from the capture camera. */
export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(BACKGROUND)
  // White light: a tinted one would shift the colours the map took from the video, a warm one
  // showing a grey floor beige.
  scene.add(new THREE.HemisphereLight('#ffffff', '#303030', 1.1))
  const sun = new THREE.DirectionalLight('#ffffff', 1.4)
  sun.position.set(0.6, 1.2, 0.4)
  scene.add(sun)

  return {
    renderer,
    scene,
    /** Frees everything in the scene on the GPU, then the renderer. */
    dispose() {
      scene.traverse(disposeMesh)
      renderer.dispose()
    },
  }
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
