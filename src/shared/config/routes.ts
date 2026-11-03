/** Every in-app path in one place, so links and the router cannot drift apart. */
export const routes = {
  jobs: () => '/jobs',
  job: (jobId: string) => `/jobs/${encodeURIComponent(jobId)}`,
  jobWalk: (jobId: string) => `/jobs/${encodeURIComponent(jobId)}/view`,
  upload: () => '/upload',
  login: () => '/login',
  loginExpired: () => '/login?expired=1',
} as const
