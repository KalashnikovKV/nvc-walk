import { expect, test } from '@playwright/test'
import { fakeService, SAMPLE } from './service'

/**
 * The main flows in a real browser on the built site. What the jsdom tests cannot see is
 * checked here: the code chunks and Rapier's .wasm load from the build, WebGL draws, the physics
 * runs and the character stands on the map.
 */

test('a reviewer builds a sample map, opens the report and walks the map', async ({ page }) => {
  await fakeService(page, { signedIn: true })
  await page.goto('/maps')

  await page.getByRole('button', { name: `Build map from ${SAMPLE.label}` }).click()
  await expect(page.getByText('Ready').first()).toBeVisible({ timeout: 20_000 })
  // The report shows the metrics of the build: 10 298 triangles in the map.
  await expect(page.getByText(/10[\s,.\u202f]?298/).first()).toBeVisible()

  const wasm = page.waitForResponse((answer) => answer.url().endsWith('.wasm') && answer.ok())
  await page.getByRole('link', { name: 'Walk the map' }).click()
  await wasm
  await expect(page.locator('canvas').first()).toBeVisible()
  await expect(page.getByText(/on the surface/)).toBeVisible({ timeout: 30_000 })
})

test('the sign-in page shows the QR code and the code to type on the phone', async ({ page }) => {
  await fakeService(page, { signedIn: false })
  await page.goto('/maps')

  await expect(page).toHaveURL(/\/login/)
  const qr = page.getByRole('img', { name: /QR code that connects this computer/ })
  await expect(qr).toBeVisible()
  await expect(qr).toHaveAttribute('src', /^data:image\/png;base64,/)
  await expect(page.getByText('KQ7P-4XHM')).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Waiting for your phone' })).toBeVisible()
})
