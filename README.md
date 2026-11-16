# nvc-walk

Browser client of NVC Maps (wireframes B1–B4 in `../business-analysis/wireframes`): upload a capture
bundle, jobs with a status filter, build report, walk check on `collision.glb`, the capture photo
next to the map drawn from the same camera (`frame.json`), package download.

React 18 · React Router 7 · TanStack Query 5 · CSS Modules · three.js + Rapier · Vitest · ESLint.

## Commands

```bash
npm install
npm run dev        # http://localhost:5173; proxies /api and /t/ to nvc-service on :8000
npm run check      # typecheck, lint (incl. FSD boundaries), format check, tests
npm run build      # typecheck + dist/ (served by this repo's nginx image)
npm run api:spec   # OpenAPI from nvc-service (activate its venv first) …
npm run api:types  # … then regenerate src/shared/api/schema.d.ts
```

## Container

The client is deployed apart from nvc-service: `Dockerfile` builds `dist/` and serves it with
nginx, which forwards `/api` and `/t/` to the service at `NVC_API_URL` (no trailing slash), so the
session cookie stays on one origin. Security headers are in `deploy/security-headers.conf`.

```bash
docker build -t nvc-walk .
docker run -p 8080:80 -e NVC_API_URL=http://host.docker.internal:8000 nvc-walk
```

The full local stack (Postgres, API, worker, this client) is `docker compose up` in
`../neuralVideoCartography`.

Sign in: the login page shows a QR code and an 8-character code; scan it (or type the code) in the
NVC Capture app on the phone and approve the browser there. Reviewers open the link from
`nvc-service test-link` and build one of the sample captures in their own workspace. The service
team's one-time link (`nvc-service login-link`) opens a confirmation page and signs in only on
**Sign in**.

Routes: `/login` · `/maps` (My maps, _Add capture_ dialog for phone sessions, samples for
reviewers) · `/maps/:id` (report, package download) · `/maps/:id/walk` · `/auth/confirm`.
Old `/jobs…` addresses redirect to `/maps…`.

## Structure — Feature-Sliced Design

```text
src/
├── app/        providers, router + session guard, global styles
├── pages/      one slice per route: sign-in, auth-confirm, maps, map-report, map-walk, error
├── widgets/    app-layout
├── features/   pair-computer, add-capture, sample-captures, sign-out, filter-jobs, walk-check, capture-compare, redeem-login
├── entities/   job (types, queries, table, metrics), session
└── shared/     api client + generated schema, routes, format, UI kit
```

A layer imports only the layers below it; slices of one layer never import each other; another
slice is imported only through its `index.ts`. ESLint (`no-restricted-imports`) enforces all three.

`src/shared/api/schema.d.ts` is generated — do not edit it by hand.
`features/walk-check/model/physics.test.ts` walks a real collision mesh from the pipeline
(the former `npm run stand`).
