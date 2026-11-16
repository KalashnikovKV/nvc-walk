const END_OF_CENTRAL_DIRECTORY = 0x06054b50
const CENTRAL_FILE_HEADER = 0x02014b50
const END_RECORD_SIZE = 22
const MAX_COMMENT = 0xffff

/** Entry names of a zip, read from its central directory: no unpacking, no dependency. */
export async function readZipEntries(file: Blob): Promise<string[]> {
  const tailSize = Math.min(file.size, END_RECORD_SIZE + MAX_COMMENT)
  const tail = new DataView(await file.slice(file.size - tailSize).arrayBuffer())

  let end = -1
  for (let at = tailSize - END_RECORD_SIZE; at >= 0; at -= 1) {
    if (tail.getUint32(at, true) === END_OF_CENTRAL_DIRECTORY) {
      end = at
      break
    }
  }
  if (end < 0) throw new Error('Not a zip archive')

  const count = tail.getUint16(end + 10, true)
  const size = tail.getUint32(end + 12, true)
  const offset = tail.getUint32(end + 16, true)
  const directory = new DataView(await file.slice(offset, offset + size).arrayBuffer())
  const decoder = new TextDecoder()

  const names: string[] = []
  for (let at = 0, index = 0; index < count && at + 46 <= directory.byteLength; index += 1) {
    if (directory.getUint32(at, true) !== CENTRAL_FILE_HEADER) break
    const nameLength = directory.getUint16(at + 28, true)
    const extraLength = directory.getUint16(at + 30, true)
    const commentLength = directory.getUint16(at + 32, true)
    const name = new Uint8Array(directory.buffer, directory.byteOffset + at + 46, nameLength)
    names.push(decoder.decode(name))
    at += 46 + nameLength + extraLength + commentLength
  }
  return names
}
