import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, type SampleCapture, type Session } from '@/data'
import { AddCaptureDialog } from '@/screens/MapsScreen/AddCaptureDialog'
import { logger } from '@/utils'
import { COMPLETE_CAPTURE, zip } from '../fixtures/zip'
import { job, renderApp, renderWithProviders, session } from '../helpers'

const signedIn = (kind: Session['kind']) =>
  vi.spyOn(api.session, 'get').mockResolvedValue(session(kind))

const captureFile = (names: string[], name = 'capture.zip') => new File([zip(names)], name)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('MapsScreen', () => {
  it('lists the maps of a phone, filters them by status and offers to add a capture file', async () => {
    signedIn('device')
    const list = vi
      .spyOn(api.jobs, 'list')
      .mockImplementation(async (status) =>
        status === 'fail' ? [] : [job(), job({ id: 'job_2', status: 'running' })],
      )

    const { router } = renderApp('/maps')

    expect(await screen.findByText('Loading your maps…')).toBeInTheDocument()
    expect(await screen.findAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText(/Maps of the places you captured/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add capture file' })).toBeInTheDocument()
    expect(screen.queryByText('Try NVC Maps with a sample capture')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Failed' }))

    expect(await screen.findByText('No maps with this status.')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?status=fail')
    expect(list).toHaveBeenLastCalledWith('fail', expect.any(AbortSignal))
    // The filter stays, so the user can leave the empty list.
    fireEvent.click(screen.getByRole('button', { name: 'All' }))
    expect(await screen.findAllByRole('listitem')).toHaveLength(2)
    expect(router.state.location.search).toBe('')
  })

  it('tells a phone user with no maps where maps come from', async () => {
    signedIn('device')
    vi.spyOn(api.jobs, 'list').mockResolvedValue([])

    renderApp('/maps?status=nonsense')

    expect(await screen.findByText(/Scan a place with the NVC Maps app/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'All' })).not.toBeInTheDocument()
  })

  it('offers a reviewer the sample captures instead of an upload', async () => {
    signedIn('guest')
    vi.spyOn(api.jobs, 'list').mockResolvedValue([])
    vi.spyOn(api.samples, 'list').mockResolvedValue([])

    renderApp('/maps')

    expect(await screen.findByText(/build one from a sample capture above/)).toBeInTheDocument()
    expect(screen.getByText(/Pick a sample capture below/)).toBeInTheDocument()
    expect(screen.getByText('No sample captures yet.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add capture file' })).not.toBeInTheDocument()
  })

  it('shows why the maps did not load and loads them again on request', async () => {
    signedIn('reference')
    vi.spyOn(logger, 'error').mockImplementation(() => {})
    vi.spyOn(api.jobs, 'list')
      .mockRejectedValueOnce(new ApiError(500, 'The service failed.'))
      .mockResolvedValue([job()])

    renderApp('/maps')

    expect(await screen.findByText('The service failed.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findAllByRole('listitem')).toHaveLength(1)
  })
})

describe('SampleCaptures', () => {
  const sofa: SampleCapture = {
    id: 1,
    label: 'Pillow on a sofa',
    note: 'A clean capture.',
    duration_sec: 24.6,
    depth_frames: 120,
    size_bytes: 3 * 1024 * 1024,
  }
  const built: SampleCapture = {
    id: 2,
    label: 'Broken poses',
    depth_frames: 80,
    size_bytes: 1024 * 1024,
    job_id: 'job_2',
  }
  const reviewer = () => {
    signedIn('guest')
    vi.spyOn(api.jobs, 'list').mockResolvedValue([])
  }

  it('describes each capture and builds one into a map of the reviewer', async () => {
    reviewer()
    vi.spyOn(api.samples, 'list').mockResolvedValue([sofa, built])
    vi.spyOn(api.samples, 'build').mockResolvedValue(job({ id: 'job_9', status: 'queued' }))
    vi.spyOn(api.jobs, 'get').mockResolvedValue(job({ id: 'job_9', status: 'queued' }))

    const { router } = renderApp('/maps')

    expect(
      await screen.findByText('25 s video · 120 LiDAR depth frames · 3 MB'),
    ).toBeInTheDocument()
    expect(screen.getByText('A clean capture.')).toBeInTheDocument()
    expect(screen.getByText('80 LiDAR depth frames · 1 MB')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open the map from Broken poses' })).toHaveAttribute(
      'href',
      '/maps/job_2',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Build map from Pillow on a sofa' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/maps/job_9'))
    expect(api.samples.build).toHaveBeenCalledWith(1)
  })

  it('spins only the sample being built and holds the others', async () => {
    reviewer()
    const other: SampleCapture = { ...sofa, id: 3, label: 'Toy elephant' }
    vi.spyOn(api.samples, 'list').mockResolvedValue([sofa, other])
    vi.spyOn(api.samples, 'build').mockReturnValue(new Promise(() => {}))

    renderApp('/maps')
    fireEvent.click(await screen.findByRole('button', { name: 'Build map from Pillow on a sofa' }))

    const building = screen.getByRole('button', { name: 'Build map from Pillow on a sofa' })
    const waiting = screen.getByRole('button', { name: 'Build map from Toy elephant' })
    await waitFor(() => expect(building).toHaveAttribute('aria-busy', 'true'))
    expect(waiting).toBeDisabled()
    expect(waiting).not.toHaveAttribute('aria-busy')
  })

  it('shows a failed list or a failed build with a way to go on', async () => {
    reviewer()
    vi.spyOn(logger, 'error').mockImplementation(() => {})
    vi.spyOn(api.samples, 'list')
      .mockRejectedValueOnce(new ApiError(500, 'Samples are not available.'))
      .mockResolvedValue([sofa])
    vi.spyOn(api.samples, 'build').mockRejectedValue(new ApiError(429, 'Too many builds.'))

    renderApp('/maps')

    expect(await screen.findByText('Samples are not available.')).toBeInTheDocument()
    fireEvent.click(
      within(screen.getByRole('region', { name: /sample capture/ })).getByRole('button', {
        name: 'Try again',
      }),
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Build map from Pillow on a sofa' }))
    expect(await screen.findByText('Too many builds.')).toBeInTheDocument()

    fireEvent.click(
      within(screen.getByRole('region', { name: /sample capture/ })).getByRole('button', {
        name: 'Try again',
      }),
    )
    await waitFor(() => expect(screen.queryByText('Too many builds.')).not.toBeInTheDocument())
  })
})

describe('AddCaptureDialog', () => {
  const open = () => {
    const view = renderWithProviders(<AddCaptureDialog />)
    fireEvent.click(screen.getByRole('button', { name: 'Add capture file' }))
    const input = view.container.querySelector('input[type="file"]') as HTMLInputElement
    const pick = (file: File) => fireEvent.change(input, { target: { files: [file] } })
    return { ...view, input, pick }
  }
  const submit = () => screen.getByRole('button', { name: 'Build map' })
  const consent = () => fireEvent.click(screen.getByRole('checkbox'))

  it('checks the file before sending and sends it only with the consent', async () => {
    let finish: (value: ReturnType<typeof job>) => void = () => {}
    const upload = vi.spyOn(api.jobs, 'upload').mockImplementation((_file, _terms, onProgress) => {
      onProgress(0.4)
      return new Promise((resolve) => {
        finish = resolve
      })
    })
    const { pick, container } = open()
    const file = captureFile(COMPLETE_CAPTURE)

    expect(submit()).toBeDisabled()
    pick(file)

    expect(await screen.findByText('The capture has everything the map needs.')).toBeInTheDocument()
    expect(screen.getByText(/capture\.zip · 1 KB/)).toBeInTheDocument()
    expect(
      within(screen.getByRole('list', { name: 'Parts of the capture' })).getAllByText(/found/),
    ).toHaveLength(4)
    expect(submit()).toBeDisabled()

    consent()
    fireEvent.click(submit())

    const progress = await screen.findByRole('progressbar', { name: 'Sending the capture' })
    await waitFor(() => expect(progress).toHaveValue(0.4))
    expect(screen.getByRole('button', { name: 'Sending…' })).toBeDisabled()
    // Closing it (× or Esc on the native dialog) hides it, but the sending goes on and
    // opening it again shows how far it is.
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Add capture file' }))
    expect(screen.getByRole('progressbar')).toHaveValue(0.4)
    expect(screen.getByRole('button', { name: 'Sending…' })).toBeDisabled()
    act(() => container.querySelector('dialog')?.close())
    await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Add capture file' }))
    expect(screen.getByRole('progressbar')).toBeInTheDocument()

    finish(job({ id: 'job_9', status: 'queued' }))
    await waitFor(() => expect(screen.queryByRole('checkbox')).not.toBeInTheDocument())
    expect(upload).toHaveBeenCalledWith(file, '2026-11-26', expect.any(Function))
  })

  it('names what is wrong with a file: missing parts, not a zip, too large', async () => {
    const { pick } = open()

    pick(captureFile(['video.mp4', 'metadata.json']))
    expect(await screen.findByText(/Some parts are missing/)).toBeInTheDocument()
    expect(screen.getAllByText(/missing$/)).toHaveLength(2)
    consent()
    expect(submit()).toBeDisabled()

    pick(new File(['plain text, long enough to be scanned'], 'notes.txt'))
    expect(await screen.findByText(/This file is not a zip archive/)).toBeInTheDocument()

    const huge = new File(['x'], 'huge.zip')
    Object.defineProperty(huge, 'size', { value: 400 * 1024 * 1024 + 1 })
    pick(huge)
    expect(await screen.findByText(/larger than 400 MB/)).toBeInTheDocument()
    expect(submit()).toBeDisabled()
  })

  it('keeps the check of the file chosen last when two are chosen in a row', async () => {
    const { pick } = open()

    pick(new File(['plain text, long enough to be scanned'], 'notes.txt'))
    pick(captureFile(COMPLETE_CAPTURE))

    expect(await screen.findByText('The capture has everything the map needs.')).toBeInTheDocument()
    expect(screen.queryByText(/not a zip archive/)).not.toBeInTheDocument()
  })

  it('shows why the service refused the capture, and starts clean after Cancel', async () => {
    vi.spyOn(logger, 'error').mockImplementation(() => {})
    vi.spyOn(api.jobs, 'upload').mockRejectedValue(
      new ApiError(400, 'The capture is missing: camera poses.'),
    )
    const { pick } = open()
    pick(captureFile(COMPLETE_CAPTURE))
    await screen.findByText('The capture has everything the map needs.')
    consent()
    fireEvent.click(submit())

    expect(await screen.findByText('The capture is missing: camera poses.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Add capture file' }))
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    expect(screen.queryByText('The capture is missing: camera poses.')).not.toBeInTheDocument()

    // Submitting with nothing chosen (Enter in the form) sends nothing.
    fireEvent.submit(screen.getByRole('checkbox').closest('form') as HTMLFormElement)
    expect(api.jobs.upload).toHaveBeenCalledTimes(1)
  })

  it('takes a dropped file, shows where it may be dropped, and ignores drops while sending', async () => {
    vi.spyOn(api.jobs, 'upload').mockReturnValue(new Promise(() => {}))
    const { pick, input } = open()
    const zone = input.closest('label') as HTMLLabelElement

    fireEvent.dragOver(zone)
    expect(zone).toHaveClass('dragging')
    fireEvent.dragLeave(zone)
    expect(zone).not.toHaveClass('dragging')

    fireEvent.drop(zone, { dataTransfer: { files: [] } })
    expect(screen.queryByRole('list', { name: 'Parts of the capture' })).not.toBeInTheDocument()
    fireEvent.change(input, { target: { files: [] } })

    fireEvent.drop(zone, {
      dataTransfer: { files: [captureFile(COMPLETE_CAPTURE, 'dropped.zip')] },
    })
    expect(await screen.findByText('The capture has everything the map needs.')).toBeInTheDocument()
    expect(screen.getByText(/dropped\.zip/)).toBeInTheDocument()

    consent()
    fireEvent.click(submit())
    await screen.findByRole('progressbar')
    fireEvent.drop(zone, { dataTransfer: { files: [captureFile([], 'late.zip')] } })
    expect(screen.getByText(/dropped\.zip/)).toBeInTheDocument()
    expect(input).toBeDisabled()
    void pick
  })
})
