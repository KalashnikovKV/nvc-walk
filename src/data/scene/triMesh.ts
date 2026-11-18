import * as THREE from 'three'

export type TriMesh = {
  vertices: Float32Array
  indices: Uint32Array
  bounds: THREE.Box3
}

/** All meshes under `root` merged into one world-space triangle soup for a Rapier trimesh. */
export function toTriMesh(root: THREE.Object3D): TriMesh {
  const vertices: number[] = []
  const indices: number[] = []
  const bounds = new THREE.Box3()
  const point = new THREE.Vector3()
  root.updateWorldMatrix(true, true)

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return
    const geometry = (node.geometry as THREE.BufferGeometry).clone().applyMatrix4(node.matrixWorld)
    const position = geometry.getAttribute('position')
    const index = geometry.getIndex()
    const offset = vertices.length / 3
    for (let i = 0; i < position.count; i += 1) {
      point.fromBufferAttribute(position, i)
      vertices.push(point.x, point.y, point.z)
      bounds.expandByPoint(point)
    }
    const count = index ? index.count : position.count
    for (let i = 0; i < count; i += 1) indices.push(offset + (index ? index.getX(i) : i))
    geometry.dispose()
  })

  return { vertices: Float32Array.from(vertices), indices: Uint32Array.from(indices), bounds }
}
