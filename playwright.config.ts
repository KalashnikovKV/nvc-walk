/// <reference types="node" />
import { defineConfig, devices } from '@playwright/test'

const port = 4174

/**
 * End-to-end tests in a real browser on the built site (`npm run build` first). The service is
 * replaced by recorded answers (e2e/service.ts); the browser, the code chunks, WebGL and
 * Rapier's .wasm are real. Locally they run in the installed Google Chrome, in CI in Chromium.
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]]
    : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    // WebGL without a GPU, as on a CI runner.
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' },
    },
  ],
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
})
