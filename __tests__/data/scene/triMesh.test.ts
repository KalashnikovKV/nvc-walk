// @vitest-environment node
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { toTriMesh } from '@/data/scene/triMesh'

describe('toTriMesh', () => {
  it('merges indexed and plain meshes into one soup in world space', () => {
    const root = new THREE.Group()
    const indexed = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
    const plain = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).toNonIndexed())
    plain.position.set(10, 0, 0)
    root.add(indexed, plain, new THREE.Group())

    const soup = toTriMesh(root)

    // 4 shared vertices + 6 separate ones; 2 triangles each.
    expect(soup.vertices).toHaveLength((4 + 6) * 3)
    expect(Array.from(soup.indices.slice(6))).toEqual([4, 5, 6, 7, 8, 9])
    expect(soup.bounds.min.x).toBe(-1)
    expect(soup.bounds.max.x).toBe(11)
  })
})
