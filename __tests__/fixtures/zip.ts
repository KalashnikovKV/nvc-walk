/** Minimal stored zip: enough structure for the central directory reader. */
export function zip(names: string[]): Blob {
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

export const COMPLETE_CAPTURE = [
  'video.mp4',
  'poses.json',
  'metadata.json',
  'depth/index.json',
  'depth/000000.depth',
]
