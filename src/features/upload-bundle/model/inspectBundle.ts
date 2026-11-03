import { readZipEntries } from '../lib/readZipEntries'

export type BundleCheck =
  | { kind: 'ready' }
  | { kind: 'incomplete'; missing: string[] }
  | { kind: 'not-zip' }

const REQUIRED_PARTS: ReadonlyArray<[label: string, present: (files: Set<string>) => boolean]> = [
  ['видео', (files) => [...files].some((name) => name.endsWith('.mp4') && !name.includes('/'))],
  ['позы', (files) => files.has('poses.json')],
  ['метаданные', (files) => files.has('metadata.json')],
  ['глубина LiDAR', (files) => files.has('depth/index.json')],
]

/**
 * Parts the bundle lacks. Mirrors `nvc.service.bundle.missing_parts`: files sit at the zip
 * root or inside one folder (macOS «Compress»); `__MACOSX/` is ignored.
 */
export function missingParts(entries: string[]): string[] {
  const names = entries.filter((name) => !name.startsWith('__MACOSX/'))
  const metadata = names.find((name) => {
    const parts = name.split('/')
    return parts.length <= 2 && parts.at(-1) === 'metadata.json'
  })
  const base = metadata?.includes('/') ? `${metadata.split('/')[0]}/` : ''
  const files = new Set(
    names.filter((name) => name.startsWith(base)).map((name) => name.slice(base.length)),
  )
  return REQUIRED_PARTS.filter(([, present]) => !present(files)).map(([label]) => label)
}

export async function inspectBundle(file: Blob): Promise<BundleCheck> {
  let entries: string[]
  try {
    entries = await readZipEntries(file)
  } catch {
    return { kind: 'not-zip' }
  }
  const missing = missingParts(entries)
  return missing.length === 0 ? { kind: 'ready' } : { kind: 'incomplete', missing }
}
