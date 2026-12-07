// @vitest-environment node
/// <reference types="node" />
/**
 * Walk acceptance (US-4.1) on a real collision mesh from the pipeline: the character
 * stands everywhere on the 80 cm zone and crosses it edge to edge. With the invisible walls
 * the pipeline adds on the edges of the zone, it stops at the edge instead of falling off.
 */
import { readFile } from 'node:fs/promises'
import RAPIER from '@dimforge/rapier3d'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { beforeAll, describe, expect, it } from 'vitest'
import { Character } from '@/data/scene/character'
import { toTriMesh, type TriMesh } from '@/data/scene/triMesh'
import { WalkTracker } from '@/data/walkCheck'

const STEP = 1 / 60
const HEIGHT = 0.11

let ground: TriMesh

beforeAll(async () => {
  const bytes = await readFile(new URL('../../fixtures/collision.glb', import.meta.url))
  const gltf = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
  ground = toTriMesh(gltf.scene)
})

/**
 * The mesh with the invisible walls of the pipeline (`zone_walls`): four upright walls on the
 * edges of the zone, from its bottom to a metre above, each facing both ways.
 */
function withWalls(mesh: TriMesh): TriMesh {
  const { min, max } = mesh.bounds
  const top = max.y + 1
  const corners = [
    [min.x, min.z],
    [max.x, min.z],
    [max.x, max.z],
    [min.x, max.z],
  ] as const
  const vertices = Array.from(mesh.vertices)
  const indices = Array.from(mesh.indices)
  corners.forEach(([x0, z0], at) => {
    const [x1, z1] = corners[(at + 1) % corners.length] as (typeof corners)[number]
    const base = vertices.length / 3
    vertices.push(x0, min.y, z0, x1, min.y, z1, x1, top, z1, x0, top, z0)
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
    indices.push(base, base + 2, base + 1, base, base + 3, base + 2)
  })
  return {
    vertices: new Float32Array(vertices),
    indices: new Uint32Array(indices),
    bounds: mesh.bounds,
  }
}

function stage(x: number, z: number, mesh: TriMesh = ground) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  world.createCollider(
    RAPIER.ColliderDesc.trimesh(mesh.vertices, mesh.indices),
    world.createRigidBody(RAPIER.RigidBodyDesc.fixed()),
  )
  const spawn = new THREE.Vector3(x, ground.bounds.max.y + HEIGHT + 0.05, z)
  const character = new Character(RAPIER, world, spawn, HEIGHT)
  const { min, max } = ground.bounds
  const tracker = new WalkTracker({
    minX: min.x,
    maxX: max.x,
    minZ: min.z,
    maxZ: max.z,
    floorY: min.y,
  })
  let lastX = x
  const run = (seconds: number, forward: number, yaw: number) => {
    for (let i = 0; i < Math.round(seconds / STEP); i += 1) {
      const at = character.step(STEP, { forward, strafe: 0 }, yaw)
      world.step()
      lastX = at.x
      tracker.update(
        { x: at.x, z: at.z, feetY: character.feetY, grounded: character.grounded },
        STEP,
      )
    }
    return tracker.current
  }
  return { run, x: () => lastX }
}

describe('walk on the reference collision mesh', () => {
  const grid = [-0.3, -0.15, 0, 0.15, 0.3]

  // On slopes steeper than the climb limit the character slides instead of standing,
  // so the grid checks only that nothing falls through the collision.
  it.each(grid.flatMap((x) => grid.map((z) => [x, z])))(
    'does not fall through at x=%s z=%s',
    (x, z) => {
      expect(stage(x, z).run(5, 0, 0).fell).toBe(false)
    },
  )

  it('stands 5 s on flat floor', () => {
    expect(stage(-0.3, 0.3).run(5.5, 0, 0).groundedFor).toBeGreaterThanOrEqual(5)
  })

  it('crosses the zone edge to edge', () => {
    // yaw = -π/2 turns "forward" into +x; slopes slow the 0.35 m/s walk down a little.
    const check = stage(-0.35, 0).run(2.2, 1, -Math.PI / 2)
    expect(check.fell).toBe(false)
    expect(check.crossed).toBe(true)
  })

  it('stops at an invisible wall on the edge instead of walking off the map', () => {
    // 4 s at 0.35 m/s from the middle is far past the edge, 0.4 m away.
    const walled = stage(0, 0, withWalls(ground))
    const check = walled.run(4, 1, -Math.PI / 2)
    expect(check.fell).toBe(false)
    expect(walled.x()).toBeLessThanOrEqual(ground.bounds.max.x)
    expect(walled.x()).toBeGreaterThan(ground.bounds.max.x - 0.1)

    // The same walk without the walls leaves the map: the walls are what stops it.
    expect(stage(0, 0).run(4, 1, -Math.PI / 2).fell).toBe(true)
  })
})
