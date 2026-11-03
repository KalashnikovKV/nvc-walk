import type RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import type { MoveIntent } from './input'

type Rapier = typeof RAPIER

const WALK_SPEED_MPS = 0.35
const GRAVITY = 9.81
const RADIUS_SHARE = 0.23
const SKIN = 0.005
const MAX_SLOPE_RAD = (50 * Math.PI) / 180
// Kept pressing down while grounded, so the controller keeps reporting the contact.
const GROUND_STICK_MPS = 0.5

/** Capsule on a kinematic character controller; height changes keep the feet on the floor. */
export class Character {
  readonly mesh: THREE.Mesh
  private readonly body: RAPIER.RigidBody
  private readonly controller: RAPIER.KinematicCharacterController
  private collider: RAPIER.Collider
  private radius = 0
  private halfHeight = 0
  private velocityY = 0

  constructor(
    private readonly rapier: Rapier,
    private readonly world: RAPIER.World,
    spawn: THREE.Vector3,
    height: number,
  ) {
    this.body = world.createRigidBody(
      rapier.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x, spawn.y, spawn.z),
    )
    this.controller = world.createCharacterController(SKIN)
    this.controller.setSlideEnabled(true)
    this.controller.enableSnapToGround(0.05)
    this.controller.setMaxSlopeClimbAngle(MAX_SLOPE_RAD)
    this.mesh = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshStandardMaterial({ color: '#00bfa5', roughness: 0.45 }),
    )
    this.collider = this.attachCapsule(height)
  }

  get grounded(): boolean {
    return this.controller.computedGrounded()
  }

  get feetY(): number {
    return this.body.translation().y - this.halfHeight - this.radius
  }

  get centerHeight(): number {
    return this.halfHeight
  }

  setHeight(height: number) {
    const feet = this.feetY
    this.world.removeCollider(this.collider, false)
    this.collider = this.attachCapsule(height)
    const at = this.body.translation()
    this.body.setTranslation({ x: at.x, y: feet + height / 2 + SKIN, z: at.z }, true)
  }

  private attachCapsule(height: number): RAPIER.Collider {
    this.radius = height * RADIUS_SHARE
    this.halfHeight = height / 2 - this.radius
    this.mesh.geometry.dispose()
    this.mesh.geometry = new THREE.CapsuleGeometry(this.radius, this.halfHeight * 2, 6, 12)
    return this.world.createCollider(
      this.rapier.ColliderDesc.capsule(this.halfHeight, this.radius),
      this.body,
    )
  }

  /** Move by the intent relative to the camera yaw; returns the new center position. */
  step(dt: number, intent: MoveIntent, yaw: number): THREE.Vector3 {
    const sin = Math.sin(yaw)
    const cos = Math.cos(yaw)
    this.velocityY = this.grounded ? -GROUND_STICK_MPS : this.velocityY - GRAVITY * dt
    this.controller.computeColliderMovement(this.collider, {
      x: (-intent.forward * sin + intent.strafe * cos) * WALK_SPEED_MPS * dt,
      y: this.velocityY * dt,
      z: (-intent.forward * cos - intent.strafe * sin) * WALK_SPEED_MPS * dt,
    })
    const move = this.controller.computedMovement()
    const at = this.body.translation()
    const next = new THREE.Vector3(at.x + move.x, at.y + move.y, at.z + move.z)
    this.body.setNextKinematicTranslation(next)
    this.mesh.position.copy(next)
    return next
  }

  dispose() {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
  }
}
