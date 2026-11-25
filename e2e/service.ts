/// <reference types="node" />
import { readFileSync } from 'node:fs'
import type { Page, Route } from '@playwright/test'

/**
 * The NVC Maps service as the browser sees it, from recorded answers (docs/api/examples of
 * the service). The map files are a real collision mesh from the pipeline, so the walk runs
 * WebGL and Rapier's physics on real geometry.
 */

export const JOB_ID = 'job_4fb128116144'

export const SAMPLE = {
  id: 7,
  label: 'S1 · Pillow on a sofa',
  note: 'Recorded with the app: 30 s around an 80 × 80 cm zone with LiDAR depth. The service builds a walkable map.',
  duration_sec: 30,
  depth_frames: 302,
  size_bytes: 95082614,
  job_id: null as string | null,
}

const QUEUED = {
  id: JOB_ID,
  label: SAMPLE.label,
  status: 'queued',
  method: null,
  reason: null,
  metrics: null,
  created_at: '2026-11-25T10:00:00Z',
  finished_at: null,
}

const READY = {
  ...QUEUED,
  status: 'success',
  method: 'metric_depth_fusion',
  metrics: {
    visual_triangles: 10298,
    collision_triangles: 2557,
    map_bytes: 211184,
    collision_bytes: 47404,
    zone_m: [0.8, 0.8],
    height_m: 0.228,
    coverage: 0.95,
    frame_count: 48,
    warnings: [],
  },
  finished_at: '2026-11-25T10:00:30Z',
}

const MESH = readFileSync(new URL('../__tests__/fixtures/collision.glb', import.meta.url))

const json = (route: Route, status: number, body: unknown) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })

/** Answers every /api call of the page; `signedIn` decides what GET /api/session says. */
export async function fakeService(page: Page, { signedIn }: { signedIn: boolean }) {
  let built = false
  let listPolls = 0

  await page.route('**/api/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    const method = route.request().method()

    if (pathname === '/api/session') {
      return signedIn
        ? json(route, 200, { kind: 'guest', can_upload: false })
        : json(route, 401, { detail: 'You are not signed in.' })
    }
    if (pathname === '/api/samples') {
      return json(route, 200, [{ ...SAMPLE, job_id: built ? JOB_ID : null }])
    }
    if (pathname === `/api/samples/${SAMPLE.id}/build` && method === 'POST') {
      built = true
      return json(route, 201, QUEUED)
    }
    if (pathname === '/api/jobs') {
      // The first look after the build sees it queued, the next ones see the map ready.
      listPolls += 1
      return json(route, 200, built ? [listPolls <= 1 ? QUEUED : READY] : [])
    }
    if (pathname === `/api/jobs/${JOB_ID}`) {
      return json(route, 200, READY)
    }
    if (pathname.endsWith('/files/map.glb') || pathname.endsWith('/files/collision.glb')) {
      return route.fulfill({ status: 200, contentType: 'model/gltf-binary', body: MESH })
    }
    if (pathname.includes('/files/frame.')) {
      return json(route, 404, { detail: 'There is no such file in the package.' })
    }
    if (pathname === '/api/pairings' && method === 'POST') {
      return json(route, 201, {
        qr: 'nvcmaps://pair?s=Xk3vL9pQ2mN7rT1wY5zA8bC4dE6fG0hJ-u2Wq7Rs1Ke',
        code: 'KQ7P-4XHM',
        expires_at: new Date(Date.now() + 120_000).toISOString(),
      })
    }
    if (pathname === '/api/pairings/claim') {
      return json(route, 200, { status: 'pending' })
    }
    return json(route, 404, { detail: `Not in the fake service: ${method} ${pathname}` })
  })
}
