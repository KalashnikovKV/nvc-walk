import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { WalkProgress, WalkSource } from '../types'
import { WalkTracker } from '../walkCheck'
import { Character } from './character'
import { combineIntents, createKeyboard, createOrbit, type Stick } from './input'
import { createStage, watchCanvasSize } from './stage'
import { showMapSurface } from './mapSurface'
import { toTriMesh } from './triMesh'

const CAMERA_DISTANCE_M = 0.55
const MAX_STEP_SEC = 0.05
const REPORT_EVERY_MS = 200
const SPAWN_CLEARANCE_M = 0.05

/** The screen shows standing time to 0.1 s, so a smaller change is not worth a re-render. */
const isNewProgress = (next: WalkProgress, shown: WalkProgress | null) =>
  !shown ||
  next.grounded !== shown.grounded ||
  next.fell !== shown.fell ||
  next.crossed !== shown.crossed ||
  Math.round(next.groundedFor * 10) !== Math.round(shown.groundedFor * 10)

export type Walk = {
  setHeight(meters: number): void
  dispose(): void
}

type Options = {
  heightM: number
  onProgress: (progress: WalkProgress) => void
  signal: AbortSignal
  /** The on-screen stick; it moves the character together with the keyboard. */
  stick: Stick
}

/**
 * Third-person walk on the collision mesh with the visual mesh drawn around it. Resolves once
 * both GLB files are loaded; an aborted signal rejects with an AbortError and frees everything.
 */
export async function createWalk(
  canvas: HTMLCanvasElement,
  source: WalkSource,
  { heightM, onProgress, signal, stick }: Options,
): Promise<Walk> {
  const loader = new GLTFLoader()
  // The physics engine is its own chunk with a separate .wasm file: the browser downloads and
  // compiles it while the map files arrive.
  const [RAPIER, visual, collision] = await Promise.all([
    import('@dimforge/rapier3d').then((module) => module.default),
    loader.loadAsync(source.mapUrl),
    loader.loadAsync(source.collisionUrl),
  ])
  signal.throwIfAborted()

  const { renderer, scene, dispose: disposeStage } = createStage(canvas)
  showMapSurface(visual)
  scene.add(visual.scene)
  const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 20)
  const stopWatchingSize = watchCanvasSize(canvas, (width, height) => {
    renderer.setSize(width, height, false)
    camera.aspect = width / Math.max(height, 1)
    camera.updateProjectionMatrix()
  })

  // Everything made from here on is undone in reverse order: by dispose(), or at once if the
  // rest of the setup throws, so a failed setup leaves no renderer, physics world or listener.
  const undo: Array<() => void> = [disposeStage, stopWatchingSize]
  const undoAll = () => {
    for (const step of undo.reverse()) step()
  }
  try {
    const ground = toTriMesh(collision.scene)
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
    undo.push(() => world.free())
    world.createCollider(
      RAPIER.ColliderDesc.trimesh(ground.vertices, ground.indices),
      world.createRigidBody(RAPIER.RigidBodyDesc.fixed()),
    )
    // Above the top of what is drawn: the collision mesh may also hold the invisible walls on
    // the edges of the zone, a metre high, and the character would fall from up there.
    const top = new THREE.Box3().setFromObject(visual.scene).max.y
    const spawn = new THREE.Vector3(0, top + heightM + SPAWN_CLEARANCE_M, 0)
    const character = new Character(RAPIER, world, spawn, heightM)
    undo.push(() => character.dispose())
    scene.add(character.mesh)

    const tracker = new WalkTracker({
      minX: ground.bounds.min.x,
      maxX: ground.bounds.max.x,
      minZ: ground.bounds.min.z,
      maxZ: ground.bounds.max.z,
      floorY: ground.bounds.min.y,
    })
    const keyboard = createKeyboard()
    undo.push(() => keyboard.dispose())
    const orbit = createOrbit(canvas)
    undo.push(() => orbit.dispose())

    let frame = 0
    let last = performance.now()
    let reportedAt = 0
    let reported: WalkProgress | null = null
    const tick = (now: number) => {
      // A frame's time is when the frame began: the first one can begin before the scene was
      // ready (while the physics .wasm compiled), and a negative step would throw the
      // character through the map. So a step is never below zero.
      const dt = Math.min(Math.max((now - last) / 1000, 0), MAX_STEP_SEC)
      last = now

      const { yaw, pitch } = orbit.angles
      const at = character.step(dt, combineIntents(keyboard.intent(), stick.intent()), yaw)
      world.step()
      const progress = tracker.update(
        { x: at.x, z: at.z, feetY: character.feetY, grounded: character.grounded },
        dt,
      )

      camera.position.set(
        at.x + Math.sin(yaw) * Math.cos(pitch) * CAMERA_DISTANCE_M,
        at.y + Math.sin(pitch) * CAMERA_DISTANCE_M,
        at.z + Math.cos(yaw) * Math.cos(pitch) * CAMERA_DISTANCE_M,
      )
      camera.lookAt(at.x, at.y + character.centerHeight, at.z)
      renderer.render(scene, camera)

      if (now - reportedAt > REPORT_EVERY_MS && isNewProgress(progress, reported)) {
        onProgress(progress)
        reported = progress
        reportedAt = now
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return {
      setHeight: (meters) => character.setHeight(meters),
      dispose() {
        cancelAnimationFrame(frame)
        undoAll()
      },
    }
  } catch (error) {
    undoAll()
    throw error
  }
}
