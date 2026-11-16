// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { bundleParts, inspectBundle, isComplete } from './inspectBundle'

/** Minimal stored zip: enough structure for the central directory reader. */
function zip(names: string[]): Blob {
  const encoder = new TextEncoder()
  const locals: Uint8Array[] = []
  const centrals: Uint8Array[] = []
  let offset = 0
  for (const name of names) {
    const bytes = encoder.encode(name)
    const local = new DataView(new ArrayBuffer(30 + bytes.length))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(26, bytes.length, true)
    new Uint8Array(local.buffer).set(bytes, 30)
    const central = new DataView(new ArrayBuffer(46 + bytes.length))
    central.setUint32(0, 0x02014b50, true)
    central.setUint16(28, bytes.length, true)
    central.setUint32(42, offset, true)
    new Uint8Array(central.buffer).set(bytes, 46)
    locals.push(new Uint8Array(local.buffer))
    centrals.push(new Uint8Array(central.buffer))
    offset += local.byteLength
  }
  const directorySize = centrals.reduce((sum, part) => sum + part.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, names.length, true)
  end.setUint16(10, names.length, true)
  end.setUint32(12, directorySize, true)
  end.setUint32(16, offset, true)
  return new Blob([...locals, ...centrals, new Uint8Array(end.buffer)])
}

const COMPLETE = [
  'video.mp4',
  'poses.json',
  'metadata.json',
  'depth/index.json',
  'depth/000000.depth',
]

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
