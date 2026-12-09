import * as THREE from 'three'

const WOOD = '#c9a27c'
const JOINT = '#9b7652'
// Steps per second at full walking speed: each leg swings forward once per step pair.
const STRIDES_PER_SECOND = 1.7
const SWING_RAD = 0.55
// How fast the limbs reach their pose and the body turns, per second.
const FOLLOW_RATE = 12
const TURN_RATE = 10

type Pivot = THREE.Group

/** Limb poses: rotation about the hinge's x axis, forward is negative (the body faces +z). */
type Pose = { hip: number; knee: number; shoulder: number; elbow: number }

const REST: Pose = { hip: 0, knee: 0, shoulder: 0, elbow: -0.15 }
const AIR: Pose = { hip: -0.55, knee: 0.95, shoulder: -0.5, elbow: -0.6 }

/**
 * A wooden artist's mannequin drawn over the physics capsule: spheres for the joints and the
 * head, capsules for the limbs, one unit tall and scaled to the character's height, feet at the
 * bottom of the capsule. It faces where it goes, swings its arms and legs with the walking
 * speed, tucks its legs in the air and comes back to rest when it stops. Only what is seen:
 * the physics stays the capsule of the character controller.
 */
export function createMannequin() {
  const wood = new THREE.MeshStandardMaterial({ color: WOOD, roughness: 0.65 })
  const joint = new THREE.MeshStandardMaterial({ color: JOINT, roughness: 0.55 })
  const geometries: THREE.BufferGeometry[] = []

  const sphere = (radius: number, material = joint) => {
    const geometry = new THREE.SphereGeometry(radius, 14, 10)
    geometries.push(geometry)
    return new THREE.Mesh(geometry, material)
  }
  /** A limb hanging down from its hinge: `length` from the hinge to the next one. */
  const limb = (length: number, radius: number) => {
    const geometry = new THREE.CapsuleGeometry(radius, Math.max(length - 2 * radius, 0.001), 4, 10)
    geometries.push(geometry)
    const mesh = new THREE.Mesh(geometry, wood)
    mesh.position.y = -length / 2
    return mesh
  }
  const pivot = (x: number, y: number, z = 0): Pivot => {
    const group = new THREE.Group()
    group.position.set(x, y, z)
    return group
  }

  const root = new THREE.Group()
  // The model stands on y = 0 of `body`, half a unit below the centre of the capsule.
  const body = new THREE.Group()
  body.position.y = -0.5
  root.add(body)

  const pelvis = sphere(0.085)
  pelvis.scale.set(1.25, 0.8, 0.9)
  pelvis.position.y = 0.52
  const torso = limb(0.26, 0.1)
  torso.position.y = 0.81 - 0.13
  torso.scale.set(1, 1, 0.75)
  const neck = limb(0.06, 0.028)
  neck.position.y = 0.86
  const head = sphere(0.068, wood)
  head.scale.set(0.9, 1.15, 0.95)
  head.position.y = 0.94
  body.add(pelvis, torso, neck, head)

  const legs = [-1, 1].map((side) => {
    const hip = pivot(side * 0.062, 0.5)
    hip.add(sphere(0.045), limb(0.24, 0.045))
    const knee = pivot(0, -0.24)
    knee.add(sphere(0.04), limb(0.23, 0.038))
    const foot = new THREE.BoxGeometry(0.05, 0.025, 0.1)
    geometries.push(foot)
    const footMesh = new THREE.Mesh(foot, wood)
    footMesh.position.set(0, -0.235, 0.022)
    knee.add(footMesh)
    hip.add(knee)
    body.add(hip)
    return { hip, knee }
  })
  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(side * 0.15, 0.79)
    shoulder.add(sphere(0.038), limb(0.17, 0.032))
    const elbow = pivot(0, -0.17)
    elbow.add(sphere(0.031), limb(0.15, 0.028))
    const hand = sphere(0.034, wood)
    hand.position.y = -0.165
    elbow.add(hand)
    shoulder.add(elbow)
    body.add(shoulder)
    return { shoulder, elbow }
  })

  let phase = 0
  const follow = (current: number, target: number, dt: number) =>
    current + (target - current) * Math.min(1, dt * FOLLOW_RATE)

  return {
    object: root as THREE.Object3D,
    setHeight(height: number) {
      root.scale.setScalar(height)
    },
    /**
     * One frame: `moveX`, `moveZ` is how far the character went in this frame, `walkSpeed` the
     * speed of a full push; `grounded` whether it stands on something.
     */
    update(dt: number, moveX: number, moveZ: number, walkSpeed: number, grounded: boolean) {
      if (dt <= 0) return
      const share = Math.min(1, Math.hypot(moveX, moveZ) / dt / walkSpeed)
      if (share > 0.05) {
        const target = Math.atan2(moveX, moveZ)
        const turn = Math.atan2(
          Math.sin(target - root.rotation.y),
          Math.cos(target - root.rotation.y),
        )
        root.rotation.y += turn * Math.min(1, dt * TURN_RATE)
      }
      phase = (phase + dt * Math.PI * 2 * STRIDES_PER_SECOND * share) % (Math.PI * 2)
      legs.forEach(({ hip, knee }, index) => {
        const swing = Math.sin(phase + index * Math.PI) * SWING_RAD * share
        const pose = grounded
          ? { hip: -swing, knee: Math.max(0, swing) * 1.1 * share }
          : { hip: AIR.hip, knee: AIR.knee }
        hip.rotation.x = follow(hip.rotation.x, grounded ? pose.hip + REST.hip : pose.hip, dt)
        knee.rotation.x = follow(knee.rotation.x, grounded ? pose.knee + REST.knee : pose.knee, dt)
      })
      arms.forEach(({ shoulder, elbow }, index) => {
        const swing = Math.sin(phase + index * Math.PI) * SWING_RAD * 0.8 * share
        shoulder.rotation.x = follow(shoulder.rotation.x, grounded ? swing : AIR.shoulder, dt)
        elbow.rotation.x = follow(
          elbow.rotation.x,
          grounded ? REST.elbow - 0.25 * share : AIR.elbow,
          dt,
        )
      })
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose()
      wood.dispose()
      joint.dispose()
    },
  }
}

export type Mannequin = ReturnType<typeof createMannequin>
