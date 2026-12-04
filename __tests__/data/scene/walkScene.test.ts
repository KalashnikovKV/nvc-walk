/**
 * The 3D scenes with everything real but the GPU: the fixture mesh from the pipeline, Rapier
 * and three.js run as in the browser; only the WebGL renderer and the file loading are fakes.
 */
/// <reference types="node" />
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WalkProgress } from '@/data'
import { parseCaptureCamera } from '@/data/captureCamera'
import { createWalk } from '@/data/scene/createWalk'
import { createStick } from '@/data/scene/input'
import { renderFromCapture } from '@/data/scene/renderFromCapture'

const renderer = vi.hoisted(() => ({
  setPixelRatio: vi.fn(),
  setSize: vi.fn(),
  render: vi.fn(),
  dispose: vi.fn(),
  outputColorSpace: '',
}))

vi.mock('three', async (original) => ({
  ...(await original<typeof THREE>()),
  WebGLRenderer: vi.fn(function WebGLRenderer() {
    return renderer
  }),
}))

/** requestAnimationFrame of a test: frames run when the test says so. */
function frames() {
  let next: FrameRequestCallback | null = null
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    next = callback
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {
    next = null
  })
  return {
    run(now: number) {
      const callback = next
      next = null
      callback?.(now)
    },
    get pending() {
      return next !== null
    },
  }
}

let observers: Array<{ resize: () => void; disconnected: boolean }>

beforeEach(async () => {
  const file = await readFile(resolve(process.cwd(), '__tests__/fixtures/collision.glb'))
  // A fresh ArrayBuffer of this realm: the loader tells a binary file by `instanceof`.
  const bytes = new ArrayBuffer(file.byteLength)
  new Uint8Array(bytes).set(file)
  vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(function (this: GLTFLoader) {
    return this.parseAsync(bytes.slice(0), '')
  })
  observers = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private readonly entry: (typeof observers)[number]
      constructor(resize: () => void) {
        this.entry = { resize, disconnected: false }
        observers.push(this.entry)
      }
      observe() {}
      disconnect() {
        this.entry.disconnected = true
      }
    },
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

const canvas = () => {
  const element = document.createElement('canvas')
  Object.defineProperties(element, { clientWidth: { value: 800 }, clientHeight: { value: 400 } })
  return element
}
const source = { mapUrl: '/map.glb', collisionUrl: '/collision.glb' }

describe('createWalk', () => {
  it('drops the character on the map, reports the walk and frees everything', async () => {
    const loop = frames()
    const progress: WalkProgress[] = []
    const walk = await createWalk(canvas(), source, {
      heightM: 0.11,
      stick: createStick(),
      onProgress: (next) => progress.push(next),
      signal: new AbortController().signal,
    })

    expect(renderer.setSize).toHaveBeenCalledWith(800, 400, false)

    // Two seconds of frames: the character lands and stands.
    const start = performance.now()
    for (let frame = 1; frame <= 120; frame += 1) loop.run(start + frame * (1000 / 60))

    expect(renderer.render).toHaveBeenCalledTimes(120)
    expect(progress.length).toBeGreaterThan(5)
    expect(progress.length).toBeLessThan(15)
    expect(progress.at(-1)).toMatchObject({ grounded: true, fell: false })

    walk.setHeight(0.2)
    loop.run(start + 3000)
    expect(progress.at(-1)?.fell).toBe(false)

    walk.dispose()
    expect(loop.pending).toBe(false)
    expect(renderer.dispose).toHaveBeenCalled()
    expect(observers.every((observer) => observer.disconnected)).toBe(true)
  })

  it('reports only what changed on the screen', async () => {
    const loop = frames()
    const progress: WalkProgress[] = []
    const walk = await createWalk(canvas(), source, {
      heightM: 0.11,
      stick: createStick(),
      onProgress: (next) => progress.push(next),
      signal: new AbortController().signal,
    })

    // Frames 250 ms apart: the standing time moves by 0.05 s each, so every second frame
    // changes nothing the screen can show.
    const start = performance.now()
    for (let frame = 1; frame <= 40; frame += 1) loop.run(start + frame * 250)

    expect(progress.length).toBeLessThan(35)
    const shown = (item: WalkProgress) => ({
      ...item,
      groundedFor: Math.round(item.groundedFor * 10),
    })
    progress.slice(1).forEach((item, at) => {
      expect(shown(item)).not.toEqual(shown(progress[at] as WalkProgress))
    })
    walk.dispose()
  })

  it('keeps the character on the map when the first frame began before the scene was ready', async () => {
    const loop = frames()
    const progress: WalkProgress[] = []
    const walk = await createWalk(canvas(), source, {
      heightM: 0.11,
      stick: createStick(),
      onProgress: (next) => progress.push(next),
      signal: new AbortController().signal,
    })

    // Opening the walk page directly: the main thread compiled the physics while the first
    // frame waited, so that frame is stamped half a second before the scene existed.
    const start = performance.now()
    loop.run(start - 500)
    for (let frame = 1; frame <= 120; frame += 1) loop.run(start + frame * (1000 / 60))

    expect(progress.every((item) => !item.fell)).toBe(true)
    expect(progress.at(-1)).toMatchObject({ grounded: true, fell: false })
    walk.dispose()
  })

  it('walks the character with the on-screen stick, and stops when it is let go', async () => {
    const loop = frames()
    const stick = createStick()
    const walk = await createWalk(canvas(), source, {
      heightM: 0.11,
      stick,
      onProgress: vi.fn(),
      signal: new AbortController().signal,
    })
    // The camera follows the character: where it looks from tells where the character is.
    const cameraAt = () => {
      const camera = renderer.render.mock.calls.at(-1)?.[1] as THREE.PerspectiveCamera
      return camera.position.clone()
    }
    const start = performance.now()
    let now = start
    const run = (seconds: number) => {
      for (let frame = 0; frame < seconds * 60; frame += 1) loop.run((now += 1000 / 60))
    }

    run(1)
    const landed = cameraAt()

    stick.move(0, -50, 50)
    run(0.5)
    const walked = cameraAt()
    expect(walked.distanceTo(landed)).toBeGreaterThan(0.05)

    stick.release()
    run(0.5)
    expect(cameraAt().distanceTo(walked)).toBeLessThan(0.01)
    walk.dispose()
  })

  it('frees the renderer and the canvas observer when the setup fails', async () => {
    frames()
    const real = vi.mocked(GLTFLoader.prototype.loadAsync).getMockImplementation()
    const broken = { scene: new THREE.Group().add(new THREE.Mesh(new THREE.BufferGeometry())) }
    vi.mocked(GLTFLoader.prototype.loadAsync)
      .mockImplementationOnce(real as never)
      .mockImplementationOnce(() => Promise.resolve(broken) as never)

    await expect(
      createWalk(canvas(), source, {
        heightM: 0.11,
        stick: createStick(),
        onProgress: vi.fn(),
        signal: new AbortController().signal,
      }),
    ).rejects.toBeInstanceOf(TypeError)

    expect(renderer.dispose).toHaveBeenCalledTimes(1)
    expect(observers.every((observer) => observer.disconnected)).toBe(true)
  })

  it('frees the physics world too when the setup fails after it was made', async () => {
    frames()
    const RAPIER = (await import('@dimforge/rapier3d')).default
    const free = vi.spyOn(RAPIER.World.prototype, 'free')
    vi.spyOn(RAPIER.ColliderDesc, 'trimesh').mockImplementationOnce(() => {
      throw new Error('bad mesh')
    })

    await expect(
      createWalk(canvas(), source, {
        heightM: 0.11,
        stick: createStick(),
        onProgress: vi.fn(),
        signal: new AbortController().signal,
      }),
    ).rejects.toThrow('bad mesh')

    expect(free).toHaveBeenCalledTimes(1)
    expect(renderer.dispose).toHaveBeenCalledTimes(1)
    expect(observers.every((observer) => observer.disconnected)).toBe(true)
  })

  it('builds nothing when the page was left while the files loaded', async () => {
    frames()
    const controller = new AbortController()
    controller.abort()

    await expect(
      createWalk(canvas(), source, {
        heightM: 0.11,
        stick: createStick(),
        onProgress: vi.fn(),
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(THREE.WebGLRenderer).not.toHaveBeenCalled()
  })
})

describe('renderFromCapture', () => {
  const camera = parseCaptureCamera({
    width: 960,
    height: 1280,
    vertical_fov_deg: 70.9,
    camera_to_map: [
      [1, 0, 0, 0],
      [0, 1, 0, 0.5],
      [0, 0, 1, 0.5],
      [0, 0, 0, 1],
    ],
  })
  if (!camera) throw new Error('the camera fixture did not parse')

  it('draws the map once, and again only when the canvas is resized', async () => {
    const view = await renderFromCapture(canvas(), '/map.glb', camera, new AbortController().signal)

    expect(renderer.render).toHaveBeenCalledTimes(1)
    observers[0]?.resize()
    expect(renderer.render).toHaveBeenCalledTimes(2)

    view.dispose()
    expect(renderer.dispose).toHaveBeenCalled()
    expect(observers[0]?.disconnected).toBe(true)
  })

  it('frees the renderer when the view cannot be set up', async () => {
    const broken = new THREE.Group()
    vi.mocked(GLTFLoader.prototype.loadAsync).mockResolvedValueOnce({ scene: broken } as never)
    const add = THREE.Object3D.prototype.add
    const spy = vi.spyOn(THREE.Object3D.prototype, 'add').mockImplementation(function (
      this: THREE.Object3D,
      ...objects: THREE.Object3D[]
    ) {
      if (objects.includes(broken)) throw new Error('broken map')
      return add.apply(this, objects)
    })

    await expect(
      renderFromCapture(canvas(), '/map.glb', camera, new AbortController().signal),
    ).rejects.toThrow('broken map')
    spy.mockRestore()
    expect(renderer.dispose).toHaveBeenCalledTimes(1)
  })

  it('draws nothing when the panel was closed while the map loaded', async () => {
    const controller = new AbortController()
    controller.abort()

    await expect(
      renderFromCapture(canvas(), '/map.glb', camera, controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(renderer.render).not.toHaveBeenCalled()
  })
})
