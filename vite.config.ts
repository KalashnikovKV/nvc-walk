import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import wasm from 'vite-plugin-wasm'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

// Dev: the SPA talks to nvc-service (port 8000) through this proxy, so the session cookie
// stays on one origin, as in the container where the API serves dist/.
const api = process.env.NVC_API ?? 'http://127.0.0.1:8000'

/**
 * Rapier's .wasm as a module. In the browser it is a separate file fetched and compiled while it
 * downloads; under Vitest there is no server to fetch it from, so the plugin is asked for its
 * SSR output, which embeds the file (it looks for a plugin named "vitest", which Vitest 5 renamed).
 */
function rapierWasm(): Plugin {
  const plugin = wasm()
  const load = plugin.load as Extract<Plugin['load'], (...args: never[]) => unknown>
  if (!process.env.VITEST) return plugin
  return {
    ...plugin,
    load: (id, options) => load.call(undefined as never, id, { ...options, ssr: true }),
  }
}

/**
 * Rapier's glue module hands the instantiated .wasm to the engine in a top-level call
 * (__wbg_set_wasm). The package marks its re-exporting modules (raw.js and others) as free of
 * side effects, so Rollup took the functions straight from the bindings and dropped the glue and
 * the .wasm with it: the engine had no memory in the browser. Every Rapier module is kept.
 */
function keepRapierWasmSetup(): Plugin {
  return {
    name: 'keep-rapier-wasm-setup',
    transform(code, id) {
      return /@dimforge[\\/]rapier3d[\\/]/.test(id)
        ? { code, map: null, moduleSideEffects: true }
        : null
    },
  }
}

export default defineConfig({
  plugins: [react(), rapierWasm(), keepRapierWasmSetup()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': api, '/t/': api },
  },
  build: { target: 'es2022' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./__tests__/setup.ts'],
    // Rapier ships an ES module only (no "main") that imports its .wasm: the tests load that file
    // through Vite, so the wasm plugin instantiates the engine as in the browser.
    alias: { '@dimforge/rapier3d': '@dimforge/rapier3d/rapier.js' },
    server: { deps: { inline: ['@dimforge/rapier3d'] } },
    css: { modules: { classNameStrategy: 'non-scoped' } },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // Generated types, and files with types or re-exports only: nothing in them runs.
      exclude: ['src/data/types/schema.d.ts', 'src/**/*.types.ts', 'src/**/index.ts'],
      reporter: ['text', 'html'],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
})
