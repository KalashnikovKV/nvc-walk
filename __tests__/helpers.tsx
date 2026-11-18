import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router'
import { createQueryClient, type Job, type JobMetrics, type Session } from '@/data'
import { appRoutes } from '@/navigation'

/** The client of the app (its error policy included), without the waits between retries. */
export function testQueryClient(): QueryClient {
  const client = createQueryClient()
  client.setDefaultOptions({ queries: { retry: false } })
  return client
}

/** The whole app at an address, as the browser would open it. */
export function renderApp(path: string, client = testQueryClient()) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, client }
}

/** One component with the providers every screen has. */
export function renderWithProviders(ui: ReactNode, path = '/', client = testQueryClient()) {
  const view = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
  return { ...view, client }
}

/** Only a phone session may add captures, as the service decides. */
export const session = (kind: Session['kind'] = 'device'): Session => ({
  kind,
  can_upload: kind === 'device',
})

export const metrics: JobMetrics = {
  visual_triangles: 42000,
  collision_triangles: 8400,
  map_bytes: 6 * 1024 * 1024,
  collision_bytes: 512 * 1024,
  zone_m: [0.8, 0.8],
  height_m: 0.3,
  warnings: [],
}

export const job = (overrides: Partial<Job> = {}): Job => ({
  id: 'job_1',
  status: 'success',
  created_at: '2026-11-03T15:03:07+00:00',
  ...overrides,
})
