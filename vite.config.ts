import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { mapDir as findMapDir } from './scripts/map-dir.mjs'

const mapDir = findMapDir()

function mapPackage(): Plugin {
  return {
    name: 'nvc-map-package',
    configureServer(server) {
      server.config.logger.info(`  map package: ${mapDir}`)
      server.middlewares.use('/map-package', (req, res, next) => {
        const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0])
        const file = path.resolve(mapDir, `.${urlPath}`)
        const root = path.resolve(mapDir)
        if (!file.startsWith(`${root}${path.sep}`) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
          next()
          return
        }
        const type = file.endsWith('.glb')
          ? 'model/gltf-binary'
          : file.endsWith('.json')
            ? 'application/json'
            : 'application/octet-stream'
        res.setHeader('Content-Type', type)
        fs.createReadStream(file).pipe(res)
      })
    },
  }
}

export default defineConfig({
  plugins: [mapPackage()],
  server: { port: 5173, strictPort: true },
  build: { target: 'es2022' },
})
