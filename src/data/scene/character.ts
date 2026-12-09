import type RAPIER from '@dimforge/rapier3d'
import * as THREE from 'three'
import type { MoveIntent } from './input'
import { createMannequin, type Mannequin } from './mannequin'

type Rapier = typeof RAPIER

const WALK_SPEED_MPS = 0.35
const GRAVITY = 9.81
const RADIUS_SHARE = 0.23
const SKIN = 0.005
const MAX_SLOPE_RAD = (50 * Math.PI) / 180
// Kept pressing down while grounded, so the controller keeps reporting the contact.
const GROUND_STICK_MPS = 0.5
const SNAP_TO_GROUND_M = 0.05
// A jump lifts the feet by this share of the character's height, whatever its scale.
export const JUMP_HEIGHT_SHARE = 0.5

/**
 * Capsule on a kinematic character controller, drawn as a wooden mannequin; height changes keep
 * the feet on the floor. It jumps from the ground only, once per press.
 */
export class Character {
  /** What is drawn: the mannequin, at the centre of the capsule. */
  readonly mesh: THREE.Object3D
  private readonly mannequin: Mannequin
  private readonly body: RAPIER.RigidBody
  private readonly controller: RAPIER.KinematicCharacterController
  private collider: RAPIER.Collider
  private radius = 0
  private halfHeight = 0
  private velocityY = 0
  private centerY: number
  private onGround = false
  // Something held the character up in the last step: the ground, or a slope too steep to
  // stand on that it is wedged against. It may jump from either, so it is never stuck.
  private supported = false
  private jumpHeld = false
  private snapping = true
  // Reused every frame: step() returns it, valid until the next step.
  private readonly next = new THREE.Vector3()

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
    this.controller.enableSnapToGround(SNAP_TO_GROUND_M)
    this.controller.setMaxSlopeClimbAngle(MAX_SLOPE_RAD)
    this.mannequin = createMannequin()
    this.mesh = this.mannequin.object
    this.mesh.position.copy(spawn)
    this.centerY = spawn.y
    this.collider = this.attachCapsule(height)
  }

  /** Whether the last step ended on the ground. */
  get grounded(): boolean {
    return this.onGround
  }

  get feetY(): number {
    return this.centerY - this.halfHeight - this.radius
  }

  get centerHeight(): number {
    return this.halfHeight
  }

  private get height(): number {
    return 2 * (this.halfHeight + this.radius)
  }

  setHeight(height: number) {
    const feet = this.feetY
    this.world.removeCollider(this.collider, false)
    this.collider = this.attachCapsule(height)
    const at = this.body.translation()
    this.centerY = feet + height / 2 + SKIN
    this.body.setTranslation({ x: at.x, y: this.centerY, z: at.z }, true)
  }

  private attachCapsule(height: number): RAPIER.Collider {
    this.radius = height * RADIUS_SHARE
    this.halfHeight = height / 2 - this.radius
    this.mannequin.setHeight(height)
    return this.world.createCollider(
      this.rapier.ColliderDesc.capsule(this.halfHeight, this.radius),
      this.body,
    )
  }

  /** Move by the intent relative to the camera yaw; returns the new center position (reused). */
  step(dt: number, intent: MoveIntent, yaw: number): THREE.Vector3 {
    const sin = Math.sin(yaw)
    const cos = Math.cos(yaw)
    // A press, not a held key: holding it does not bounce the character again on landing.
    const jump = Boolean(intent.jump) && !this.jumpHeld
    this.jumpHeld = Boolean(intent.jump)
    if (jump && this.supported) {
      this.velocityY = Math.sqrt(2 * GRAVITY * JUMP_HEIGHT_SHARE * this.height)
    } else if (this.onGround) {
      this.velocityY = -GROUND_STICK_MPS
    } else {
      this.velocityY -= GRAVITY * dt
    }
    // Snapping to the ground would pull a rising character straight back down.
    this.setSnapping(this.velocityY <= 0)
    const wanted = this.velocityY * dt
    this.controller.computeColliderMovement(this.collider, {
      x: (-intent.forward * sin + intent.strafe * cos) * WALK_SPEED_MPS * dt,
      y: wanted,
      z: (-intent.forward * cos - intent.strafe * sin) * WALK_SPEED_MPS * dt,
    })
    this.onGround = this.controller.computedGrounded()
    const move = this.controller.computedMovement()
    // The head hit something: the jump ends there instead of pressing against it.
    if (wanted > 0 && move.y < wanted * 0.5) this.velocityY = 0
    this.supported = this.onGround || (wanted < 0 && move.y > wanted * 0.5)
    const at = this.body.translation()
    this.next.set(at.x + move.x, at.y + move.y, at.z + move.z)
    this.centerY = this.next.y
    this.body.setNextKinematicTranslation(this.next)
    this.mesh.position.copy(this.next)
    this.mannequin.update(dt, move.x, move.z, WALK_SPEED_MPS, this.onGround)
    return this.next
  }

  private setSnapping(on: boolean) {
    if (on === this.snapping) return
    if (on) this.controller.enableSnapToGround(SNAP_TO_GROUND_M)
    else this.controller.disableSnapToGround()
    this.snapping = on
  }

  dispose() {
    this.mannequin.dispose()
  }
}
