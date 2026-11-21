// @vitest-environment node
import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { createStage } from '@/data/scene/stage'

const renderer = vi.hoisted(() => ({
  setPixelRatio: vi.fn(),
  dispose: vi.fn(),
  outputColorSpace: '',
}))

vi.mock('three', async (original) => ({
  ...(await original<typeof THREE>()),
  WebGLRenderer: vi.fn(function WebGLRenderer() {
    return renderer
  }),
}))

vi.stubGlobal('window', { devicePixelRatio: 3 })

describe('createStage', () => {
  it('frees geometries, materials and their textures, then the renderer', () => {
    const stage = createStage({} as HTMLCanvasElement)
    expect(renderer.setPixelRatio).toHaveBeenCalledWith(2)

    const texture = new THREE.Texture()
    const painted = new THREE.MeshStandardMaterial({ map: texture })
    const plain = new THREE.MeshBasicMaterial()
    const single = new THREE.MeshBasicMaterial()
    const geometries = [new THREE.BoxGeometry(), new THREE.BoxGeometry()]
    stage.scene.add(
      new THREE.Mesh(geometries[0], [painted, plain]),
      new THREE.Mesh(geometries[1], single),
    )
    const freed = [texture, painted, plain, single, ...geometries].map((item) =>
      vi.spyOn(item, 'dispose'),
    )

    stage.dispose()

    for (const spy of freed) expect(spy).toHaveBeenCalledTimes(1)
    expect(renderer.dispose).toHaveBeenCalledTimes(1)
  })
})
