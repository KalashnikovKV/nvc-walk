// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { bundleParts, inspectBundle, isComplete } from '@/data/captureBundle'
import { COMPLETE_CAPTURE as COMPLETE, zip } from '../fixtures/zip'

describe('inspectBundle', () => {
  const missing = (check: Awaited<ReturnType<typeof inspectBundle>>) =>
    check.kind === 'checked'
      ? check.parts.filter((part) => !part.present).map((p) => p.label)
      : null

  it('accepts a complete bundle at the zip root', async () => {
    const check = await inspectBundle(zip(COMPLETE))
    expect(missing(check)).toEqual([])
    expect(isComplete(check)).toBe(true)
  })

  it('accepts a bundle inside one folder and ignores __MACOSX', async () => {
    const names = [...COMPLETE.map((name) => `capture/${name}`), '__MACOSX/capture/._video.mp4']
    expect(missing(await inspectBundle(zip(names)))).toEqual([])
  })

  it('marks each missing part', async () => {
    const check = await inspectBundle(zip(['video.mp4', 'metadata.json']))
    expect(missing(check)).toEqual(['Camera poses', 'LiDAR depth'])
    expect(isComplete(check)).toBe(false)
  })

  it('rejects a file that is not a zip', async () => {
    await expect(inspectBundle(new Blob(['not a zip']))).resolves.toEqual({ kind: 'not-zip' })
  })

  it('does not count a video nested deeper than the bundle root', () => {
    const parts = bundleParts([
      'clips/video.mp4',
      'poses.json',
      'metadata.json',
      'depth/index.json',
    ])
    expect(parts.filter((part) => !part.present).map((part) => part.label)).toEqual(['Video'])
  })
})

describe('inspectBundle size', () => {
  it('refuses a file larger than the service accepts before reading it', async () => {
    const huge = { size: 400 * 1024 * 1024 + 1 } as Blob
    expect(await inspectBundle(huge)).toEqual({ kind: 'too-large' })
    expect(isComplete({ kind: 'too-large' })).toBe(false)
  })
})
