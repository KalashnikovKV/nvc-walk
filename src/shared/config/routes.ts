/** Every in-app path in one place, so links and the router cannot drift apart. */
export const routes = {
  maps: () => '/maps',
  map: (jobId: string) => `/maps/${encodeURIComponent(jobId)}`,
  mapWalk: (jobId: string) => `/maps/${encodeURIComponent(jobId)}/walk`,
  login: () => '/login',
} as const
