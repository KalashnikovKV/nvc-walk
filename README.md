# nvc-walk

Browser client of NVC Maps: sign in with the phone, jobs with a status filter, build report, walk
check on `collision.glb`, the capture photo next to the map drawn from the same camera
(`frame.json`), package download. Architecture, routes, state, the API it uses and the checklist of
the Front-end criterion are in [docs/frontend.md](docs/frontend.md).

React 18 · React Router 7 · TanStack Query 5 · CSS Modules · three.js + Rapier · Vitest · ESLint.

## Commands

```bash
npm install
npm run dev        # http://localhost:5173; proxies /api and /t/ to nvc-service on :8000
npm run check      # typecheck, lint (incl. layer boundaries), format check, tests with coverage
npm run test:coverage  # tests only; fails below 100 %, report in coverage/index.html
npm run build      # typecheck + dist/ (served by this repo's nginx image)
npm run api:spec   # OpenAPI from nvc-service (activate its venv first) …
npm run api:types  # … then regenerate src/data/types/schema.d.ts
```

## Container

The client is deployed apart from nvc-service: `Dockerfile` builds `dist/` and serves it with
nginx, which forwards `/api` and `/t/` to the service at `NVC_API_URL` (no trailing slash), so the
session cookie stays on one origin. Security headers are in `deploy/security-headers.conf`. nginx
runs as a user without root rights (port 8080) and passes the service the address that really
connected, never an `X-Forwarded-For` written by the client.

```bash
docker build -t nvc-walk .
docker run -p 8080:8080 -e NVC_API_URL=http://host.docker.internal:8000 nvc-walk
```

The full local stack (Postgres, API, worker, this client) is `docker compose up` in
`../neuralVideoCartography`.

Sign in: the login page shows a QR code and an 8-character code; scan it (or type the code) in the
NVC Capture app on the phone and approve the browser there. Reviewers open the link from
`nvc-service test-link` and build one of the sample captures in their own workspace. The service
team's one-time link (`nvc-service login-link`) opens a confirmation page and signs in only on
**Continue**.

Routes (`src/navigation/routes.ts`): `/login` · `/maps` (My maps, _Add capture_ dialog for phone
sessions, samples for reviewers) · `/maps/:jobId` (report, package download) ·
`/maps/:jobId/walk` · `/auth/:token` (team link). Any other address goes to My maps.

## Structure

The same layout as the React Native apps (`../nvc-capture`, Coinchecker): what a file is decides
where it lives.

```text
src/
├── main.tsx, App.tsx      entry; React Query and the router
├── navigation/            router.tsx (screens loaded on first visit), RequireSession, routes.ts
│                          (RoutePath and the links built from it)
├── screens/               SignInScreen, TeamLinkScreen, MapsScreen, MapScreen, WalkScreen,
│                          ErrorScreen; components used by one screen live in its folder
├── components/            shared UI: Alert, Breadcrumbs, Button, Dialog, JobGate, Loading,
│   └── layouts/           PageHeader, QueryError, StatusBadge; AppLayout
├── data/                  api.ts (ApiClient + the api facade), queryKeys, queryClient, jobs,
│   │                      captureBundle, walkCheck, pairing (PairingSession)
│   ├── hooks/             React Query hooks and useNow
│   ├── scene/             three.js + Rapier: stage, character, input, trimesh, walk, capture view
│   └── types/             API types (aliases of the generated schema.d.ts), bundle, walk, pairing
├── res/                   constants.ts, styles/ (global, tokens, visuallyHidden)
└── utils/                 format, readZipEntries
__tests__/                 by layer, with setup.ts and fixtures/
```

- A layer imports only the layers below it (res → utils → data → components → screens →
  navigation), another layer only through its `index.ts`, and inside a layer by relative paths.
  ESLint (`no-restricted-imports`) enforces all three.
- Allowed deep imports: `@/data/hooks`; `@/data/scene`, kept out of the data barrel so three.js and
  Rapier load only with the walk screen; `@/navigation/routes`, because the router imports the
  components that link to screens. `screens/` has no barrel: every screen is its own chunk.
- A component folder holds `Name.tsx`, `Name.module.css`, `Name.types.ts` and `index.ts`; a screen
  keeps the props of its own components in `NameScreen.types.ts`.
- `src/data/types/schema.d.ts` is generated — do not edit it by hand.
- `__tests__/data/scene/physics.test.ts` walks a real collision mesh from the pipeline.
