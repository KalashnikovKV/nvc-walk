import RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const RADIUS = 0.025
const HALF_HEIGHT = 0.03
const WALK_SPEED = 0.35
const PACKAGE_URL = '/map-package'

function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector)
  if (!found) throw new Error(`walk page is missing ${selector}`)
  return found
}

const canvas = element<HTMLCanvasElement>('#view')
const status = element<HTMLElement>('#status')

const keys = new Set<string>()
window.addEventListener('keydown', (event) => keys.add(event.code))
window.addEventListener('keyup', (event) => keys.delete(event.code))

let yaw = 0.6
let pitch = 0.7
let dragging = false
let lastX = 0
let lastY = 0
canvas.addEventListener('pointerdown', (event) => {
  dragging = true
  lastX = event.clientX
  lastY = event.clientY
  canvas.setPointerCapture(event.pointerId)
})
canvas.addEventListener('pointerup', () => {
  dragging = false
})
canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return
  yaw -= (event.clientX - lastX) * 0.005
  pitch = Math.min(1.2, Math.max(0.2, pitch + (event.clientY - lastY) * 0.005))
  lastX = event.clientX
  lastY = event.clientY
})

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.outputColorSpace = THREE.SRGBColorSpace
const scene = new THREE.Scene()
scene.background = new THREE.Color('#1a1e24')
const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 20)
scene.add(new THREE.HemisphereLight('#f4f1ea', '#2a3038', 1.1))
const sun = new THREE.DirectionalLight('#fff6e8', 1.4)
sun.position.set(0.6, 1.2, 0.4)
scene.add(sun)

const pawn = new THREE.Mesh(
  new THREE.CapsuleGeometry(RADIUS, HALF_HEIGHT * 2, 6, 12),
  new THREE.MeshStandardMaterial({ color: '#1d4e89', roughness: 0.45 }),
)
scene.add(pawn)

function resize() {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  renderer.setSize(width, height, false)
  camera.aspect = width / Math.max(height, 1)
  camera.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)

type WalkBody = {
  world: RAPIER.World
  body: RAPIER.RigidBody
  collider: RAPIER.Collider
  controller: RAPIER.KinematicCharacterController
  floorY: number
}

function meshGeometry(root: THREE.Object3D): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  root.updateWorldMatrix(true, true)
  root.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    const geometry = mesh.geometry.clone()
    geometry.applyMatrix4(mesh.matrixWorld)
    parts.push(geometry)
  })
  return parts.length === 1 ? parts[0] : BufferGeometryMerge(parts)
}

function BufferGeometryMerge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = new THREE.BufferGeometry()
  const positions: number[] = []
  const indices: number[] = []
  let offset = 0
  for (const geometry of parts) {
    const position = geometry.getAttribute('position')
    const index = geometry.getIndex()
    for (let i = 0; i < position.count; i += 1) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i))
    }
    if (index) {
      for (let i = 0; i < index.count; i += 1) indices.push(index.getX(i) + offset)
    } else {
      for (let i = 0; i < position.count; i += 1) indices.push(offset + i)
    }
    offset += position.count
  }
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  merged.setIndex(indices)
  return merged
}

function colliderArrays(geometry: THREE.BufferGeometry): { vertices: Float32Array; indices: Uint32Array } {
  const position = geometry.getAttribute('position')
  const vertices = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i += 1) {
    vertices[i * 3] = position.getX(i)
    vertices[i * 3 + 1] = position.getY(i)
    vertices[i * 3 + 2] = position.getZ(i)
  }
  const index = geometry.getIndex()
  const indices = index
    ? new Uint32Array(index.array)
    : Uint32Array.from({ length: position.count }, (_, i) => i)
  return { vertices, indices }
}

async function loadWalk(): Promise<{ body: WalkBody }> {
  await RAPIER.init()
  const loader = new GLTFLoader()
  const [visual, collision] = await Promise.all([
    loader.loadAsync(`${PACKAGE_URL}/map.glb`),
    loader.loadAsync(`${PACKAGE_URL}/collision.glb`),
  ])
  scene.add(visual.scene)
  const geometry = meshGeometry(collision.scene)
  geometry.computeBoundingBox()
  const box = geometry.boundingBox
  if (!box) throw new Error('collision mesh has no bounds')

  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  const { vertices, indices } = colliderArrays(geometry)
  const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
  world.createCollider(RAPIER.ColliderDesc.trimesh(vertices, indices), ground)

  const spawnY = box.max.y + HALF_HEIGHT + RADIUS + 0.05
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, spawnY, 0),
  )
  const collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF_HEIGHT, RADIUS), body)
  const controller = world.createCharacterController(0.005)
  controller.setSlideEnabled(true)
  controller.enableSnapToGround(0.05)
  controller.setMaxSlopeClimbAngle((50 * Math.PI) / 180)
  return { body: { world, body, collider, controller, floorY: box.min.y } }
}

let velocityY = 0
let groundedFor = 0
let fell = false

function step(walk: WalkBody, dt: number) {
  const forward = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0)
  const strafe = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0)
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  velocityY = walk.controller.computedGrounded() ? 0 : velocityY - 9.81 * dt
  const desired = {
    x: (-forward * sin + strafe * cos) * WALK_SPEED * dt,
    y: velocityY * dt,
    z: (-forward * cos - strafe * sin) * WALK_SPEED * dt,
  }
  walk.controller.computeColliderMovement(walk.collider, desired)
  const movement = walk.controller.computedMovement()
  const position = walk.body.translation()
  const next = {
    x: position.x + movement.x,
    y: position.y + movement.y,
    z: position.z + movement.z,
  }
  walk.body.setNextKinematicTranslation(next)
  walk.world.step()
  pawn.position.set(next.x, next.y, next.z)
  const distance = 0.55
  camera.position.set(
    next.x + Math.sin(yaw) * Math.cos(pitch) * distance,
    next.y + 0.08 + Math.sin(pitch) * distance,
    next.z + Math.cos(yaw) * Math.cos(pitch) * distance,
  )
  camera.lookAt(next.x, next.y + 0.04, next.z)

  const feet = next.y - HALF_HEIGHT - RADIUS
  if (feet < walk.floorY - 0.02) fell = true
  if (walk.controller.computedGrounded() && !fell) groundedFor += dt
}

function describe(walk: WalkBody): string {
  if (fell) return 'Персонаж провалился ниже опоры.'
  if (groundedFor >= 5) return `На опоре уже ${groundedFor.toFixed(0)} с. Можно идти от края до края.`
  if (walk.controller.computedGrounded()) return 'Персонаж стоит на опоре.'
  return 'Персонаж ещё в воздухе.'
}

const walk = await loadWalk().catch((error: unknown) => {
  status.textContent = error instanceof Error ? error.message : 'Карта не загрузилась.'
  throw error
})
status.textContent = 'Персонаж ещё в воздухе.'

let last = performance.now()
let statusAt = 0
function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.05)
  last = now
  step(walk.body, dt)
  if (now - statusAt > 200) {
    status.textContent = describe(walk.body)
    statusAt = now
  }
  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
