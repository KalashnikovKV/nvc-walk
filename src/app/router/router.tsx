import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { ErrorPage } from '@/pages/error'
import { AppLayout } from '@/widgets/app-layout'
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
          { path: 'login', lazy: page(() => import('@/pages/login').then((m) => m.LoginPage)) },
          {
            path: 'auth/:token',
            lazy: page(() => import('@/pages/auth-confirm').then((m) => m.AuthConfirmPage)),
          },
          {
            element: <RequireSession />,
            children: [
              { index: true, element: <Navigate to="/jobs" replace /> },
              { path: 'jobs', lazy: page(() => import('@/pages/jobs').then((m) => m.JobsPage)) },
              {
                path: 'jobs/:jobId',
                lazy: page(() => import('@/pages/job-report').then((m) => m.JobReportPage)),
              },
              {
                path: 'jobs/:jobId/view',
                lazy: page(() => import('@/pages/job-walk').then((m) => m.JobWalkPage)),
              },
              {
                path: 'upload',
                lazy: page(() => import('@/pages/upload').then((m) => m.UploadPage)),
              },
              { path: '*', element: <Navigate to="/jobs" replace /> },
            ],
          },
        ],
      },
    ],
  },
])
