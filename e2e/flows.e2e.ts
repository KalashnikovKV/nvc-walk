import { expect, test } from '@playwright/test'
import { fakeService, JOB_ID, SAMPLE } from './service'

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
  // A mouse means keys: no stick over the map.
  await expect(page.getByText(/Move with W A S D or the arrow keys/)).toBeVisible()
  await expect(page.locator('canvas ~ [aria-hidden="true"]')).toHaveCount(0)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('the character walks with the stick in the corner of the map', async ({ page }) => {
    await fakeService(page, { signedIn: true })
    await page.goto(`/maps/${JOB_ID}/walk`)

    await expect(page.getByText(/Move with the stick in the corner of the map/)).toBeVisible()
    await expect(
      page.getByLabel(
        'Map with the character. Move with the stick in the corner, jump with the round button.',
      ),
    ).toBeVisible()
    await expect(page.getByText(/on the surface/)).toBeVisible({ timeout: 30_000 })
    // The stick holds the knob; the round jump button next to it holds only its arrow.
    const stick = page.locator('canvas ~ [aria-hidden="true"]:has(span)')
    await expect(stick).toBeVisible()
    await expect(page.locator('canvas ~ [aria-hidden="true"]', { hasText: '↑' })).toBeVisible()

    // The knob follows the thumb inside the ring and comes back when it is let go. That the
    // stick moves the character is checked on the real physics in walkScene.test.ts.
    const knob = stick.locator('span')
    // The stick sits at the bottom of the map, below the fold on a phone: scroll to it first.
    await stick.scrollIntoViewIfNeeded()
    const ring = await stick.boundingBox()
    if (!ring) throw new Error('the stick has no box')
    const centre = { x: ring.x + ring.width / 2, y: ring.y + ring.height / 2 }
    // A real touch, as a phone sends it: the browser turns it into pointer events of a finger.
    const cdp = await page.context().newCDPSession(page)
    const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = centre.y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: centre.x, y }],
      })
    await finger('touchStart')
    for (const share of [0.25, 0.5, 0.75, 1])
      await finger('touchMove', centre.y - ring.height * share)
    await expect(knob).toHaveCSS('transform', `matrix(1, 0, 0, 1, 0, -${ring.height / 2})`)
    await page.waitForTimeout(500)
    await finger('touchEnd')
    await expect(knob).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
    await expect(page.getByText('fell through the surface')).toHaveCount(0)
  })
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
