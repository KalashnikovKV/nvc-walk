// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readZipEntries } from '@/utils'
import { zip } from '../fixtures/zip'

describe('readZipEntries', () => {
  it('lists the files of a zip without unpacking it', async () => {
    await expect(readZipEntries(zip(['a.txt', 'folder/b.txt']))).resolves.toEqual([
      'a.txt',
      'folder/b.txt',
    ])
  })

  it('refuses a file without a zip directory', async () => {
    await expect(readZipEntries(new Blob(['plain text, long enough to scan']))).rejects.toThrow(
      'Not a zip archive',
    )
    await expect(readZipEntries(new Blob(['tiny']))).rejects.toThrow('Not a zip archive')
  })

  it('stops at a directory entry that is damaged', async () => {
    const bytes = new Uint8Array(await zip(['a.txt', 'b.txt']).arrayBuffer())
    // The second central header starts after two local headers and the first central one.
    const second = 2 * (30 + 5) + 46 + 5
    bytes[second] = 0
    await expect(readZipEntries(new Blob([bytes]))).resolves.toEqual(['a.txt'])
  })
})
