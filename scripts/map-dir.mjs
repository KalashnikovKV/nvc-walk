import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const resultsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../neuralVideoCartography/nvc-results',
)

function succeeded(dir) {
  try {
    const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'))
    return report.status === 'success' && fs.existsSync(path.join(dir, 'collision.glb'))
  } catch {
    return false
  }
}

// NVC_MAP points at a package directory; without it, the newest successful nvc run is used.
export function mapDir() {
  if (process.env.NVC_MAP) return path.resolve(process.env.NVC_MAP)
  const runs = fs
    .readdirSync(resultsDir)
    .sort()
    .reverse()
    .map((name) => path.join(resultsDir, name))
  const run = runs.find(succeeded)
  if (!run) throw new Error(`no successful map package in ${resultsDir}`)
  return run
}
