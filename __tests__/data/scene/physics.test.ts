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
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Character, JUMP_HEIGHT_SHARE } from '@/data/scene/character'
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
  /** Frames with the given intent; returns the highest feet and whether it ended grounded. */
  const steps = (seconds: number, intent: { forward: number; strafe: number; jump?: boolean }) => {
    let top = -Infinity
    for (let i = 0; i < Math.round(seconds / STEP); i += 1) {
      character.step(STEP, intent, 0)
      world.step()
      top = Math.max(top, character.feetY)
    }
    return { top, grounded: character.grounded, feetY: character.feetY }
  }
  /** Seconds in the air after one press of jump, until the character stands again. */
  const airtime = () => {
    character.step(STEP, { forward: 0, strafe: 0, jump: true }, 0)
    world.step()
    let seconds = STEP
    while (!character.grounded && seconds < 2) {
      character.step(STEP, { forward: 0, strafe: 0 }, 0)
      world.step()
      seconds += STEP
    }
    return seconds
  }
  return { run, steps, airtime, world, x: () => lastX }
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

  it('jumps half its height from the ground, lands, and jumps again only on a new press', () => {
    const still = { forward: 0, strafe: 0 }
    const play = stage(-0.3, 0.3)
    const floor = play.steps(1, still).feetY

    // One press: the feet rise about half the height of the character, then it lands.
    const up = play.steps(0.6, { ...still, jump: true })
    expect(up.top - floor).toBeGreaterThan(HEIGHT * JUMP_HEIGHT_SHARE * 0.8)
    expect(up.top - floor).toBeLessThan(HEIGHT * JUMP_HEIGHT_SHARE * 1.2)
    expect(up.grounded).toBe(true)
    expect(Math.abs(up.feetY - floor)).toBeLessThan(0.01)

    // The key still held after landing does not bounce it again; a new press does.
    expect(play.steps(0.3, { ...still, jump: true }).top - floor).toBeLessThan(0.01)
    play.steps(0.1, still)
    expect(play.steps(0.3, { ...still, jump: true }).top - floor).toBeGreaterThan(HEIGHT * 0.3)
  })

  it('jumps from where something holds it up, even when the engine does not call it ground', () => {
    // On some real maps the controller stops the fall on steep bits by the backpack but does not
    // report ground there: the character must still be able to jump out.
    const play = stage(-0.3, 0.3)
    const floor = play.steps(1, { forward: 0, strafe: 0 }).feetY
    const grounded = vi
      .spyOn(RAPIER.KinematicCharacterController.prototype, 'computedGrounded')
      .mockReturnValue(false)
    play.steps(0.3, { forward: 0, strafe: 0 })
    expect(play.steps(0.3, { forward: 0, strafe: 0, jump: true }).top - floor).toBeGreaterThan(
      HEIGHT * 0.3,
    )
    grounded.mockRestore()
  })

  it('ends a jump at a ceiling instead of pressing against it', () => {
    const still = { forward: 0, strafe: 0 }
    const free = stage(-0.3, 0.3)
    free.steps(1, still)
    const freeAirtime = free.airtime()

    const low = stage(-0.3, 0.3)
    const floor = low.steps(1, still).feetY
    // A slab 2 cm above the head.
    low.world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.1, 0.005, 0.1).setTranslation(-0.3, floor + HEIGHT + 0.025, 0.3),
    )
    const top = low.steps(0.01, still).feetY
    expect(low.airtime()).toBeLessThan(freeAirtime * 0.8)
    expect(low.steps(0.5, still).feetY - top).toBeLessThan(0.01)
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
