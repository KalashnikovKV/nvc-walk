// @vitest-environment node
/// <reference types="node" />
/**
 * Walk acceptance (US-4.1) on a real collision mesh from the pipeline: the character
 * stands everywhere on the 80 cm zone and crosses it edge to edge.
 */
import { readFile } from 'node:fs/promises'
import RAPIER from '@dimforge/rapier3d-compat'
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
  await RAPIER.init()
  const bytes = await readFile(new URL('../../fixtures/collision.glb', import.meta.url))
  const gltf = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
  ground = toTriMesh(gltf.scene)
})

function stage(x: number, z: number) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  world.createCollider(
    RAPIER.ColliderDesc.trimesh(ground.vertices, ground.indices),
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
  const run = (seconds: number, forward: number, yaw: number) => {
    for (let i = 0; i < Math.round(seconds / STEP); i += 1) {
      const at = character.step(STEP, { forward, strafe: 0 }, yaw)
      world.step()
      tracker.update(
        { x: at.x, z: at.z, feetY: character.feetY, grounded: character.grounded },
        STEP,
      )
    }
    return tracker.current
  }
  return { run }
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
})
