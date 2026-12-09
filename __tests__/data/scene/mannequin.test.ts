import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { createMannequin } from '@/data/scene/mannequin'

const STEP = 1 / 60
const SPEED = 0.35

/** The pose of one hinge: a node with no mesh of its own, found by its order in the body. */
const hinges = (mannequin: ReturnType<typeof createMannequin>) => {
  const body = mannequin.object.children[0] as THREE.Group
  const pivots = body.children.filter((node) => node instanceof THREE.Group)
  return { hips: pivots.slice(0, 2), shoulders: pivots.slice(2, 4) }
}

describe('createMannequin', () => {
  it('is as tall as the character, standing on the bottom of the capsule', () => {
    const mannequin = createMannequin()
    mannequin.setHeight(0.11)
    mannequin.object.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(mannequin.object)

    expect(box.max.y - box.min.y).toBeGreaterThan(0.11 * 0.95)
    expect(box.max.y - box.min.y).toBeLessThan(0.11 * 1.05)
    // The model's origin is the centre of the capsule: the feet are half the height below it.
    expect(box.min.y).toBeCloseTo(-0.055, 2)
    mannequin.dispose()
  })

  it('turns where it walks and swings its legs, tucks them in the air, and rests when stopped', () => {
    const mannequin = createMannequin()
    const { hips, shoulders } = hinges(mannequin)

    // One second walking along +x at full speed.
    let widest = 0
    for (let i = 0; i < 60; i += 1) {
      mannequin.update(STEP, SPEED * STEP, 0, SPEED, true)
      widest = Math.max(widest, Math.abs((hips[0] as THREE.Group).rotation.x))
    }
    expect(mannequin.object.rotation.y).toBeCloseTo(Math.PI / 2, 1)
    expect(widest).toBeGreaterThan(0.3)
    // The arm swings against the leg of its side.
    expect(Math.sign((shoulders[0] as THREE.Group).rotation.x)).toBe(
      -Math.sign((hips[0] as THREE.Group).rotation.x),
    )

    for (let i = 0; i < 30; i += 1) mannequin.update(STEP, 0, 0, SPEED, false)
    expect((hips[0] as THREE.Group).rotation.x).toBeLessThan(-0.4)
    expect((hips[1] as THREE.Group).rotation.x).toBeLessThan(-0.4)

    for (let i = 0; i < 60; i += 1) mannequin.update(STEP, 0, 0, SPEED, true)
    expect(Math.abs((hips[0] as THREE.Group).rotation.x)).toBeLessThan(0.02)
    mannequin.dispose()
  })
})
