import * as THREE from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'

/**
 * Maps built before 26 November 2026 carry no material: the glTF default is fully metallic and
 * draws them dark, without normals they show black facets, and their vertex colours are sRGB
 * where glTF expects linear. Such a map is drawn as the pipeline writes maps now: one matte
 * material, smooth normals, linear colours. A map with its own material is drawn as it is.
 */
export function showMapSurface(map: GLTF): void {
  const json = map.parser?.json as { materials?: unknown[] } | undefined
  if (json?.materials?.length) return

  map.scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return
    const geometry = node.geometry as THREE.BufferGeometry
    const colors = geometry.getAttribute('color')
    if (colors) {
      const color = new THREE.Color()
      for (let index = 0; index < colors.count; index += 1) {
        color.setRGB(
          colors.getX(index),
          colors.getY(index),
          colors.getZ(index),
          THREE.SRGBColorSpace,
        )
        colors.setXYZ(index, color.r, color.g, color.b)
      }
      colors.needsUpdate = true
    }
    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals()
    ;(node.material as THREE.Material).dispose()
    node.material = new THREE.MeshStandardMaterial({
      vertexColors: Boolean(colors),
      metalness: 0,
      roughness: 0.9,
    })
  })
}
