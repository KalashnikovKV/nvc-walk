import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type * as Scene from '@/data/scene'
import { api, ApiError, type CaptureCamera, type WalkProgress, type WalkState } from '@/data'
import { renderFromCapture, useWalk, type Stick } from '@/data/scene'
import { parseCaptureCamera } from '@/data/captureCamera'
import { MapFromCapture } from '@/screens/WalkScreen/MapFromCapture'
import { WalkHud } from '@/screens/WalkScreen/WalkHud'
import { logger } from '@/utils'
import { job, renderApp, session } from '../helpers'

// The GPU side is covered in data/scene; here the screens get a walk the test controls.
vi.mock('@/data/scene', async (original) => ({
  ...(await original<typeof Scene>()),
  useWalk: vi.fn(),
  renderFromCapture: vi.fn(),
}))

const FRAME = {
  width: 960,
  height: 1280,
  vertical_fov_deg: 70.9,
  camera_to_map: [
    [1, 0, 0, 0],
    [0, 1, 0, 0.5],
    [0, 0, 1, 0.5],
    [0, 0, 0, 1],
  ],
}
const camera = parseCaptureCamera(FRAME) as CaptureCamera
const progress = (overrides: Partial<WalkProgress> = {}): WalkProgress => ({
  grounded: true,
  groundedFor: 6,
  fell: false,
  crossed: true,
  ...overrides,
})
const walkIs = (state: WalkState) => vi.mocked(useWalk).mockReturnValue(state)
const signedIn = () => vi.spyOn(api.session, 'get').mockResolvedValue(session('device'))

afterEach(() => {
  vi.restoreAllMocks()
  vi.mocked(useWalk).mockReset()
  vi.mocked(renderFromCapture).mockReset()
})

describe('WalkScreen', () => {
  it('walks a ready map: the files of this job, the checklist, the verdict, the height', async () => {
    signedIn()
    vi.spyOn(api.jobs, 'get').mockResolvedValue(job())
    vi.spyOn(api.jobs, 'captureFrame').mockResolvedValue(null)
    walkIs({ status: 'ready', progress: progress() })

    renderApp('/maps/job_1/walk')

    expect(await screen.findByRole('heading', { name: 'Walk check' })).toBeInTheDocument()
    expect(vi.mocked(useWalk).mock.calls.at(-1)?.slice(1, 3)).toEqual([
      {
        mapUrl: '/api/jobs/job_1/files/map.glb',
        collisionUrl: '/api/jobs/job_1/files/collision.glb',
      },
      0.11,
    ])
    // Timers and counters change many times a second: nothing here is a live region.
    expect(document.querySelector('[aria-live]')).toBeNull()
    expect(screen.getByText('crossed edge to edge ✓')).toBeInTheDocument()
    expect(screen.getByText('on the surface · 0:06')).toBeInTheDocument()
    expect(screen.getAllByText(/— done$/)).toHaveLength(3)
    expect(screen.getByRole('status')).toHaveTextContent(/passed|ready|walk/i)
    expect(screen.getByRole('link', { name: /Map of 3 Nov/ })).toHaveAttribute(
      'href',
      '/maps/job_1',
    )

    fireEvent.change(screen.getByRole('slider'), { target: { value: '20' } })
    expect(screen.getByText(/Character height \(view only\): 20 cm/)).toBeInTheDocument()
    expect(vi.mocked(useWalk).mock.calls.at(-1)?.[2]).toBe(0.2)

    expect(
      await screen.findByText('This build has no camera position, so only the photo is shown.'),
    ).toBeInTheDocument()
  })

  it('gives a touch screen a stick in the corner instead of the keys', async () => {
    signedIn()
    vi.spyOn(api.jobs, 'get').mockResolvedValue(job())
    vi.spyOn(api.jobs, 'captureFrame').mockResolvedValue(null)
    walkIs({ status: 'ready', progress: progress() })
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(pointer: coarse)',
      addEventListener() {},
      removeEventListener() {},
    }))
    const capture = vi.fn()
    Element.prototype.setPointerCapture = capture

    renderApp('/maps/job_1/walk')

    expect(
      await screen.findByText(
        /Move with the stick in the corner of the map, jump with the round button, drag the map/,
      ),
    ).toBeInTheDocument()
    const canvas = screen.getByLabelText(
      'Map with the character. Move with the stick in the corner, jump with the round button.',
    )
    const ring = canvas.parentElement?.querySelector(':scope > [aria-hidden="true"]') as HTMLElement
    const knob = ring.firstElementChild as HTMLElement
    const stick = vi.mocked(useWalk).mock.calls.at(-1)?.[3] as Stick
    // A ring of 100 px with its centre at (150, 150).
    vi.spyOn(ring, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 100,
      width: 100,
      height: 100,
    } as DOMRect)
    const touch = (type: string, x: number, y: number) =>
      fireEvent(ring, new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }))

    touch('pointerdown', 150, 100)
    expect(capture).toHaveBeenCalled()
    expect(stick.intent()).toEqual({ forward: 1, strafe: 0 })
    expect(knob.style.transform).toBe('translate(0px, -50px)')

    touch('pointermove', 175, 150)
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0.5 })

    touch('pointerup', 175, 150)
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0 })
    expect(knob.style.transform).toBe('translate(0px, 0px)')
    touch('pointermove', 150, 100)
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0 })

    touch('pointerdown', 200, 150)
    touch('pointercancel', 200, 150)
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0 })

    // The round button across from the stick jumps while it is held.
    const jump = screen.getByText('↑')
    fireEvent(jump, new MouseEvent('pointerdown', { bubbles: true }))
    expect(stick.intent()).toMatchObject({ jump: true })
    fireEvent(jump, new MouseEvent('pointerup', { bubbles: true }))
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0 })
    fireEvent(jump, new MouseEvent('pointerdown', { bubbles: true }))
    fireEvent(jump, new MouseEvent('pointercancel', { bubbles: true }))
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0 })

    // The stick goes away while a finger still holds it: the character stops.
    touch('pointerdown', 150, 100)
    expect(stick.intent()).toEqual({ forward: 1, strafe: 0 })
    cleanup()
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0 })

    vi.unstubAllGlobals()
    Reflect.deleteProperty(Element.prototype, 'setPointerCapture')
  })

  it('opens only for a map that is ready', async () => {
    signedIn()
    vi.spyOn(api.jobs, 'get').mockResolvedValue(job({ status: 'running' }))

    renderApp('/maps/job_1/walk')

    expect(
      await screen.findByText('The walk check opens when the map is ready.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the map' })).toHaveAttribute(
      'href',
      '/maps/job_1',
    )
    expect(useWalk).not.toHaveBeenCalled()
  })

  it('says the map did not load, and a fall fails the check', async () => {
    signedIn()
    vi.spyOn(api.jobs, 'get').mockResolvedValue(job())
    vi.spyOn(api.jobs, 'captureFrame').mockResolvedValue(null)
    walkIs({ status: 'error' })

    const { router } = renderApp('/maps/job_1/walk')
    expect(await screen.findByText(/The map did not load. Reload the page/)).toBeInTheDocument()
    expect(screen.getByText('the map did not load')).toBeInTheDocument()
    expect(screen.getAllByText(/— not done yet$/)).toHaveLength(3)

    walkIs({ status: 'ready', progress: progress({ fell: true, grounded: false }) })
    await act(() => router.navigate('/maps/job_1'))
    await act(() => router.navigate('/maps/job_1/walk'))
    expect(await screen.findByText('fell through the surface')).toBeInTheDocument()
    expect(screen.getByText(/— failed$/)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})

describe('WalkHud', () => {
  it('says what the character is doing in every state', () => {
    const text = (state: WalkState) => {
      const { container, unmount } = render(<WalkHud state={state} />)
      const lines = Array.from(container.querySelectorAll('li'), (item) => item.textContent)
      unmount()
      return lines
    }

    expect(text({ status: 'loading' })).toEqual([
      'character',
      'loading the map',
      'size is for viewing only',
    ])
    expect(text({ status: 'ready', progress: null })[1]).toBe('in the air')
    expect(
      text({ status: 'ready', progress: progress({ grounded: false, crossed: false }) })[1],
    ).toBe('in the air')
  })
})

describe('CaptureCompare', () => {
  const open = async () => {
    signedIn()
    vi.spyOn(api.jobs, 'get').mockResolvedValue(job())
    walkIs({ status: 'loading' })
    renderApp('/maps/job_1/walk')
    await screen.findByRole('heading', { name: 'Compare with the real place' })
  }

  it('lays the map drawn from the capture camera over the photo', async () => {
    let answer: (frame: unknown) => void = () => {}
    vi.spyOn(api.jobs, 'captureFrame').mockReturnValue(
      new Promise((resolve) => {
        answer = resolve
      }),
    )
    const view = { dispose: vi.fn() }
    vi.mocked(renderFromCapture).mockResolvedValue(view)
    await open()

    expect(screen.getByText('Loading the camera position…')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Map' })).not.toBeInTheDocument()
    const photo = screen.getByRole('img', { name: 'This place as the capture camera saw it' })
    expect(photo).toHaveAttribute('src', '/api/jobs/job_1/files/frame.jpg')
    // Until the camera is known the frame keeps the usual 4:3 of a photo.
    expect(photo.parentElement).toHaveStyle({ maxWidth: '560px' })

    await act(async () => answer(FRAME))
    expect(await screen.findByText(/drawn from the same camera as the photo/)).toBeInTheDocument()
    expect(photo.parentElement).toHaveStyle({ maxWidth: '315px' })
    expect(screen.getByRole('button', { name: 'Photo' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Map' }))
    expect(photo).not.toBeVisible()
    expect(screen.getByLabelText('The map from the same camera as the photo')).toBeInTheDocument()
    await waitFor(() =>
      expect(renderFromCapture).toHaveBeenCalledWith(
        expect.any(HTMLCanvasElement),
        '/api/jobs/job_1/files/map.glb',
        expect.objectContaining({ width: 960, height: 1280 }),
        expect.any(AbortSignal),
      ),
    )

    // Back to the photo only hides the map: it is kept, not drawn again on the next switch.
    const map = screen.getByLabelText('The map from the same camera as the photo')
    fireEvent.click(screen.getByRole('button', { name: 'Photo' }))
    expect(photo).toBeVisible()
    expect(map).not.toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Map' }))
    expect(map).toBeVisible()
    expect(photo).not.toBeVisible()
    expect(renderFromCapture).toHaveBeenCalledTimes(1)
    expect(view.dispose).not.toHaveBeenCalled()

    cleanup()
    expect(view.dispose).toHaveBeenCalledTimes(1)
  })

  it('does not blame the build when the camera position failed to load', async () => {
    vi.spyOn(logger, 'error').mockImplementation(() => {})
    const frame = vi
      .spyOn(api.jobs, 'captureFrame')
      .mockRejectedValueOnce(new ApiError(0, 'Cannot reach NVC Maps.'))
      .mockResolvedValue(FRAME)
    await open()

    expect(await screen.findByText(/The photo position could not be loaded/)).toBeInTheDocument()
    expect(screen.queryByText(/has no camera position/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Map' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('button', { name: 'Map' })).toBeInTheDocument()
    expect(frame).toHaveBeenCalledTimes(2)
  })

  it('says so when the photo is not available', async () => {
    vi.spyOn(api.jobs, 'captureFrame').mockResolvedValue(null)
    await open()

    fireEvent.error(screen.getByRole('img', { name: 'This place as the capture camera saw it' }))

    expect(screen.getByText('The capture photo is not available')).toBeInTheDocument()
  })
})

describe('MapFromCapture', () => {
  it('says the map did not load, and logs why', async () => {
    const log = vi.spyOn(logger, 'error').mockImplementation(() => {})
    const error = new Error('404')
    vi.mocked(renderFromCapture).mockRejectedValue(error)

    render(<MapFromCapture jobId="job_1" camera={camera} hidden={false} />)

    expect(await screen.findByText('The map did not load')).toBeInTheDocument()
    expect(log).toHaveBeenCalledWith('The map from the capture camera did not load', error)
  })

  it('frees a map that finished loading after the panel was closed, and stays quiet', async () => {
    const log = vi.spyOn(logger, 'error').mockImplementation(() => {})
    const view = { dispose: vi.fn() }
    let loaded: (value: typeof view) => void = () => {}
    vi.mocked(renderFromCapture).mockReturnValueOnce(
      new Promise((resolve) => {
        loaded = resolve
      }),
    )
    render(<MapFromCapture jobId="job_1" camera={camera} hidden={false} />).unmount()
    await act(async () => loaded(view))
    expect(view.dispose).toHaveBeenCalledTimes(1)

    let failed: (error: unknown) => void = () => {}
    vi.mocked(renderFromCapture).mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        failed = reject
      }),
    )
    render(<MapFromCapture jobId="job_1" camera={camera} hidden={false} />).unmount()
    await act(async () => failed(new Error('aborted')))
    expect(log).not.toHaveBeenCalled()
  })
})
