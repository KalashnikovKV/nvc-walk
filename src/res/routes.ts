import { generatePath } from 'react-router'

/** Every screen's address pattern; the router and the links below are built from these. */
export const RoutePath = {
  Login: '/login',
  TeamLink: '/auth/:token',
  Maps: '/maps',
  Map: '/maps/:jobId',
  MapWalk: '/maps/:jobId/walk',
  Privacy: '/privacy',
} as const

export type RoutePath = (typeof RoutePath)[keyof typeof RoutePath]

/**
 * Links to screens, so links and the router cannot drift apart. React Router fills in and
 * encodes the params, and a param the path needs but the call leaves out does not compile.
 */
export const routes = {
  login: () => RoutePath.Login,
  maps: () => RoutePath.Maps,
  map: (jobId: string) => generatePath(RoutePath.Map, { jobId }),
  mapWalk: (jobId: string) => generatePath(RoutePath.MapWalk, { jobId }),
  privacy: () => RoutePath.Privacy,
} as const
