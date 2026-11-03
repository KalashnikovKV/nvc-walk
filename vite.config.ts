import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Dev: the SPA talks to nvc-service (port 8000) through this proxy, so the session cookie
// stays on one origin, as in the container where the API serves dist/.
const api = process.env.NVC_API ?? 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': api, '/t/': api },
  },
  build: { target: 'es2022' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/shared/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
})
