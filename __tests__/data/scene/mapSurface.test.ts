import * as THREE from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { describe, expect, it } from 'vitest'
import { showMapSurface } from '@/data/scene/mapSurface'

/** A loaded map as GLTFLoader gives it: a triangle, the glTF default material, and `materials`
 *  in the file's JSON only when the file has its own. */
function loadedMap({ colours, ownMaterial }: { colours: boolean; ownMaterial: boolean }) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0, 1], 3),
  )
  if (colours) {
    // The orange of the sofa in the sample capture, stored as sRGB bytes by the old pipeline.
    const bytes = new Uint8Array([166, 70, 45, 255, 166, 70, 45, 255, 166, 70, 45, 255])
    geometry.setAttribute('color', new THREE.BufferAttribute(bytes, 4, true))
  }
  const defaultMaterial = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 1 })
  const mesh = new THREE.Mesh(geometry, defaultMaterial)
  const scene = new THREE.Group()
  scene.add(new THREE.Group().add(mesh))
  const json = ownMaterial ? { materials: [{ name: 'nvc_map' }] } : {}
  return { map: { scene, parser: { json } } as unknown as GLTF, mesh, defaultMaterial }
}

describe('showMapSurface', () => {
  it('draws a map without a material matte, smooth and in its real colours', () => {
    const { map, mesh, defaultMaterial } = loadedMap({ colours: true, ownMaterial: false })

    showMapSurface(map)

    const material = mesh.material as THREE.MeshStandardMaterial
    expect(material).not.toBe(defaultMaterial)
    expect(material.metalness).toBe(0)
    expect(material.roughness).toBe(0.9)
    expect(material.vertexColors).toBe(true)
    expect(mesh.geometry.getAttribute('normal')).toBeDefined()
    // sRGB 166 / 255 is linear 0.38: the byte that glTF expects is 97.
    expect(
      Array.from((mesh.geometry.getAttribute('color').array as Uint8Array).slice(0, 4)),
    ).toEqual([97, 16, 7, 255])
  })

  it('leaves a map with its own material as it is', () => {
    const { map, mesh, defaultMaterial } = loadedMap({ colours: true, ownMaterial: true })

    showMapSurface(map)

    expect(mesh.material).toBe(defaultMaterial)
    expect(mesh.geometry.getAttribute('normal')).toBeUndefined()
  })

  it('keeps the normals a map already has', () => {
    const { map, mesh } = loadedMap({ colours: false, ownMaterial: false })
    const normals = new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)
    mesh.geometry.setAttribute('normal', normals)

    showMapSurface(map)

    expect(mesh.geometry.getAttribute('normal')).toBe(normals)
  })

  it('draws a map without colours matte too', () => {
    const { map, mesh } = loadedMap({ colours: false, ownMaterial: false })

    showMapSurface(map)

    expect((mesh.material as THREE.MeshStandardMaterial).vertexColors).toBe(false)
    expect((mesh.material as THREE.MeshStandardMaterial).metalness).toBe(0)
  })
})
