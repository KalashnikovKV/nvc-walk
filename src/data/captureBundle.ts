import { MAX_CAPTURE_BYTES } from '@/res'
import { readZipEntries } from '@/utils'
import { BundleCheckKind, type BundleCheck, type BundlePart } from './types'

const REQUIRED_PARTS: ReadonlyArray<
  [label: string, file: string, present: (files: Set<string>) => boolean]
> = [
  [
    'Video',
    '.mp4',
    (files) => [...files].some((name) => name.endsWith('.mp4') && !name.includes('/')),
  ],
  ['Camera poses', 'poses.json', (files) => files.has('poses.json')],
  ['Metadata', 'metadata.json', (files) => files.has('metadata.json')],
  ['LiDAR depth', 'depth/', (files) => files.has('depth/index.json')],
]

/**
 * Each part of a capture and whether the zip has it. Mirrors `nvc.service.bundle.missing_parts`:
 * files sit at the zip root or inside one folder (macOS «Compress»); `__MACOSX/` is ignored.
 */
export function bundleParts(entries: string[]): BundlePart[] {
  const names = entries.filter((name) => !name.startsWith('__MACOSX/'))
  const metadata = names.find((name) => {
    const parts = name.split('/')
    return parts.length <= 2 && parts.at(-1) === 'metadata.json'
  })
  const base = metadata?.includes('/') ? `${metadata.split('/')[0]}/` : ''
  const files = new Set(
    names.filter((name) => name.startsWith(base)).map((name) => name.slice(base.length)),
  )
  return REQUIRED_PARTS.map(([label, file, present]) => ({ label, file, present: present(files) }))
}

export const isComplete = (check: BundleCheck | null) =>
  check?.kind === BundleCheckKind.Checked && check.parts.every((part) => part.present)

/**
 * Checks the size and reads only the zip's list of files, so a wrong file is caught before a
 * long upload.
 */
export async function inspectBundle(file: Blob): Promise<BundleCheck> {
  if (file.size > MAX_CAPTURE_BYTES) return { kind: BundleCheckKind.TooLarge }
  try {
    return { kind: BundleCheckKind.Checked, parts: bundleParts(await readZipEntries(file)) }
  } catch {
    return { kind: BundleCheckKind.NotZip }
  }
}
