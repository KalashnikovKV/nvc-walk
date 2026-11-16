import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { ErrorPage } from '@/pages/error'
import { routes } from '@/shared/config/routes'
import { AppLayout } from '@/widgets/app-layout'
import { LegacyJob } from './LegacyJob'
import { RequireSession } from './RequireSession'

/** A page chunk loaded on first visit; the walk page carries three.js and Rapier. */
const page = (load: () => Promise<ComponentType>) => async () => ({ Component: await load() })

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        errorElement: <ErrorPage />,
        children: [
          {
            path: 'login',
            lazy: page(() => import('@/pages/sign-in').then((m) => m.SignInPage)),
          },
          {
            path: 'auth/:token',
            lazy: page(() => import('@/pages/auth-confirm').then((m) => m.AuthConfirmPage)),
          },
          {
            element: <RequireSession />,
            children: [
              { index: true, element: <Navigate to={routes.maps()} replace /> },
              { path: 'maps', lazy: page(() => import('@/pages/maps').then((m) => m.MapsPage)) },
              {
                path: 'maps/:jobId',
                lazy: page(() => import('@/pages/map-report').then((m) => m.MapReportPage)),
              },
              {
                path: 'maps/:jobId/walk',
                lazy: page(() => import('@/pages/map-walk').then((m) => m.MapWalkPage)),
              },
              { path: 'jobs', element: <Navigate to={routes.maps()} replace /> },
              { path: 'jobs/:jobId', element: <LegacyJob /> },
              { path: 'jobs/:jobId/view', element: <LegacyJob walk /> },
              { path: '*', element: <Navigate to={routes.maps()} replace /> },
            ],
          },
        ],
      },
    ],
  },
])
