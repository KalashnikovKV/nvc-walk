import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AppLayout, Loading } from '@/components'
import { ErrorScreen } from '@/screens/ErrorScreen'
import { RoutePath, routes } from '@/res'
import { RequireSession } from './RequireSession'

/** A screen loaded as its own chunk on first visit: the walk screen carries three.js and Rapier. */
const screen = (load: () => Promise<ComponentType>) => async () => ({ Component: await load() })

/** Every screen of the web client; any other address goes to My maps. */
export const appRoutes: RouteObject[] = [
  {
    element: <AppLayout />,
    // Shown while the chunk of the first screen loads: the layout itself is not there yet.
    hydrateFallbackElement: <Loading label="Opening the page…" />,
    errorElement: <ErrorScreen />,
    children: [
      {
        errorElement: <ErrorScreen />,
        children: [
          {
            path: RoutePath.Login,
            lazy: screen(() => import('@/screens/SignInScreen').then((m) => m.SignInScreen)),
          },
          {
            path: RoutePath.Privacy,
            lazy: screen(() => import('@/screens/PrivacyScreen').then((m) => m.PrivacyScreen)),
          },
          {
            path: RoutePath.TeamLink,
            lazy: screen(() => import('@/screens/TeamLinkScreen').then((m) => m.TeamLinkScreen)),
          },
          {
            element: <RequireSession />,
            children: [
              {
                path: RoutePath.Maps,
                lazy: screen(() => import('@/screens/MapsScreen').then((m) => m.MapsScreen)),
              },
              {
                path: RoutePath.Map,
                lazy: screen(() => import('@/screens/MapScreen').then((m) => m.MapScreen)),
              },
              {
                path: RoutePath.MapWalk,
                lazy: screen(() => import('@/screens/WalkScreen').then((m) => m.WalkScreen)),
              },
              { path: '*', element: <Navigate to={routes.maps()} replace /> },
            ],
          },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(appRoutes)
