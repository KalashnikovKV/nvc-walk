import RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { WalkTracker, type WalkCheck } from '../walkCheck'
import { Character } from './character'
import { createKeyboard, createOrbit } from './input'
import { toTriMesh } from './triMesh'

const CAMERA_DISTANCE_M = 0.55
const MAX_STEP_SEC = 0.05
const REPORT_EVERY_MS = 200
const SPAWN_CLEARANCE_M = 0.05

export type WalkSource = { mapUrl: string; collisionUrl: string }

export type Walk = {
  setHeight(meters: number): void
  dispose(): void
}

type Options = {
  heightM: number
  onCheck: (check: WalkCheck) => void
  signal: AbortSignal
}

function createStage(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#141a24')
  scene.add(new THREE.HemisphereLight('#f4f1ea', '#2a3038', 1.1))
  const sun = new THREE.DirectionalLight('#fff6e8', 1.4)
  sun.position.set(0.6, 1.2, 0.4)
  scene.add(sun)

  const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 20)
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas
    renderer.setSize(width, height, false)
    camera.aspect = width / Math.max(height, 1)
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  return {
    renderer,
    scene,
    camera,
    dispose() {
      observer.disconnect()
      renderer.dispose()
    },
  }
}

/**
 * Third-person walk on the collision mesh with the visual mesh drawn around it. Resolves once
 * both GLB files are loaded; an aborted signal rejects with an AbortError and frees everything.
 */
export async function createWalk(
  canvas: HTMLCanvasElement,
  source: WalkSource,
  { heightM, onCheck, signal }: Options,
): Promise<Walk> {
  const loader = new GLTFLoader()
  const [, visual, collision] = await Promise.all([
    RAPIER.init(),
    loader.loadAsync(source.mapUrl),
    loader.loadAsync(source.collisionUrl),
  ])
  signal.throwIfAborted()

  const stage = createStage(canvas)
  stage.scene.add(visual.scene)

  const ground = toTriMesh(collision.scene)
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  world.createCollider(
    RAPIER.ColliderDesc.trimesh(ground.vertices, ground.indices),
    world.createRigidBody(RAPIER.RigidBodyDesc.fixed()),
  )
  const spawn = new THREE.Vector3(0, ground.bounds.max.y + heightM + SPAWN_CLEARANCE_M, 0)
  const character = new Character(RAPIER, world, spawn, heightM)
  stage.scene.add(character.mesh)

  const tracker = new WalkTracker({
    minX: ground.bounds.min.x,
    maxX: ground.bounds.max.x,
    minZ: ground.bounds.min.z,
    maxZ: ground.bounds.max.z,
    floorY: ground.bounds.min.y,
  })
  const keyboard = createKeyboard()
  const orbit = createOrbit(canvas)

  let frame = 0
  let last = performance.now()
  let reportedAt = 0
  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, MAX_STEP_SEC)
    last = now

    const { yaw, pitch } = orbit.angles
    const at = character.step(dt, keyboard.intent(), yaw)
    world.step()
    const check = tracker.update(
      { x: at.x, z: at.z, feetY: character.feetY, grounded: character.grounded },
      dt,
    )

    stage.camera.position.set(
      at.x + Math.sin(yaw) * Math.cos(pitch) * CAMERA_DISTANCE_M,
      at.y + Math.sin(pitch) * CAMERA_DISTANCE_M,
      at.z + Math.cos(yaw) * Math.cos(pitch) * CAMERA_DISTANCE_M,
    )
    stage.camera.lookAt(at.x, at.y + character.centerHeight, at.z)
    stage.renderer.render(stage.scene, stage.camera)

    if (now - reportedAt > REPORT_EVERY_MS) {
      onCheck(check)
      reportedAt = now
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)

  return {
    setHeight: (meters) => character.setHeight(meters),
    dispose() {
      cancelAnimationFrame(frame)
      keyboard.dispose()
      orbit.dispose()
      character.dispose()
      world.free()
      stage.dispose()
    },
  }
}
