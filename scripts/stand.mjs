import fs from 'node:fs'
import path from 'node:path'
import RAPIER from '@dimforge/rapier3d-compat'
import { mapDir } from './map-dir.mjs'

const file = path.join(mapDir(), 'collision.glb')
console.log(`map package: ${path.dirname(file)}`)

function readMesh(glbPath) {
  const buf = fs.readFileSync(glbPath)
  const jsonLength = buf.readUInt32LE(12)
  const json = JSON.parse(buf.subarray(20, 20 + jsonLength).toString('utf8'))
  const bin = buf.subarray(20 + jsonLength + 8)
  const primitive = json.meshes[0].primitives[0]
  return {
    vertices: readAccessor(json, bin, json.accessors[primitive.attributes.POSITION]),
    indices: readAccessor(json, bin, json.accessors[primitive.indices]),
  }
}

function readAccessor(json, bin, accessor) {
  const view = json.bufferViews[accessor.bufferView]
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  const components = accessor.type === 'SCALAR' ? 1 : 3
  const count = accessor.count * components
  const offset = bin.byteOffset + start
  if (accessor.componentType === 5126) return new Float32Array(bin.buffer, offset, count).slice()
  if (accessor.componentType === 5125) return new Uint32Array(bin.buffer, offset, count).slice()
  return Uint32Array.from(new Uint16Array(bin.buffer, offset, count))
}

const RADIUS = 0.025
const HALF = 0.03
const { vertices, indices } = readMesh(file)
await RAPIER.init()
const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
world.createCollider(RAPIER.ColliderDesc.trimesh(vertices, indices), ground)

let minY = Infinity
let maxY = -Infinity
for (let i = 1; i < vertices.length; i += 3) {
  minY = Math.min(minY, vertices[i])
  maxY = Math.max(maxY, vertices[i])
}

const points = [-0.3, -0.15, 0, 0.15, 0.3]
let held = 0
let dropped = 0
for (const x of points) {
  for (const z of points) {
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, maxY + 0.2, z),
    )
    const collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF, RADIUS), body)
    const controller = world.createCharacterController(0.005)
    controller.enableSnapToGround(0.05)
    let velocityY = 0
    let grounded = 0
    for (let step = 0; step < 300; step += 1) {
      const dt = 1 / 60
      velocityY = controller.computedGrounded() ? 0 : velocityY - 9.81 * dt
      controller.computeColliderMovement(collider, { x: 0, y: velocityY * dt, z: 0 })
      const movement = controller.computedMovement()
      const position = body.translation()
      body.setNextKinematicTranslation({
        x: position.x + movement.x,
        y: position.y + movement.y,
        z: position.z + movement.z,
      })
      world.step()
      if (controller.computedGrounded()) grounded += dt
    }
    const feet = body.translation().y - HALF - RADIUS
    const heldUp = feet >= minY - 0.02
    if (heldUp) held += 1
    else dropped += 1
    console.log(
      `${heldUp ? 'hold' : 'fall'} x=${x.toFixed(2)} z=${z.toFixed(2)} feet=${feet.toFixed(3)} grounded=${grounded.toFixed(2)}s`,
    )
    world.removeRigidBody(body)
  }
}

const body = world.createRigidBody(
  RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(-0.35, maxY + 0.2, 0),
)
const collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF, RADIUS), body)
const controller = world.createCharacterController(0.005)
controller.setSlideEnabled(true)
controller.enableSnapToGround(0.05)
let velocityY = 0
let crossed = false
for (let step = 0; step < 420; step += 1) {
  const dt = 1 / 60
  velocityY = controller.computedGrounded() ? 0 : velocityY - 9.81 * dt
  controller.computeColliderMovement(collider, { x: 0.35 * dt, y: velocityY * dt, z: 0 })
  const movement = controller.computedMovement()
  const position = body.translation()
  body.setNextKinematicTranslation({
    x: position.x + movement.x,
    y: position.y + movement.y,
    z: position.z + movement.z,
  })
  world.step()
  if (body.translation().x >= 0.35) {
    crossed = true
    break
  }
}
const end = body.translation()
const endFeet = end.y - HALF - RADIUS
console.log(
  `cross x=${end.x.toFixed(3)} z=${end.z.toFixed(3)} feet=${endFeet.toFixed(3)} crossed=${crossed}`,
)
console.log(`held ${held}, fell ${dropped}, floor ${minY.toFixed(3)}, top ${maxY.toFixed(3)}`)
if (dropped > 0 || endFeet < minY - 0.02) process.exitCode = 1
