import * as THREE from 'three'

export type TriMesh = {
  vertices: Float32Array
  indices: Uint32Array
  bounds: THREE.Box3
}

/** All meshes under `root` merged into one world-space triangle soup for a Rapier trimesh. */
export function toTriMesh(root: THREE.Object3D): TriMesh {
  root.updateWorldMatrix(true, true)
  const meshes: THREE.Mesh[] = []
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) meshes.push(node)
  })

  let vertexCount = 0
  let indexCount = 0
  for (const mesh of meshes) {
    const geometry = mesh.geometry as THREE.BufferGeometry
    vertexCount += geometry.getAttribute('position').count
    indexCount += geometry.getIndex()?.count ?? geometry.getAttribute('position').count
  }

  const vertices = new Float32Array(vertexCount * 3)
  const indices = new Uint32Array(indexCount)
  const bounds = new THREE.Box3()
  const point = new THREE.Vector3()
  let vertexAt = 0
  let indexAt = 0
  for (const mesh of meshes) {
    const geometry = mesh.geometry as THREE.BufferGeometry
    const position = geometry.getAttribute('position')
    const index = geometry.getIndex()
    for (let i = 0; i < position.count; i += 1) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
      point.toArray(vertices, (vertexAt + i) * 3)
      bounds.expandByPoint(point)
    }
    const count = index ? index.count : position.count
    for (let i = 0; i < count; i += 1) {
      indices[indexAt + i] = vertexAt + (index ? index.getX(i) : i)
    }
    vertexAt += position.count
    indexAt += count
  }

  return { vertices, indices, bounds }
}
