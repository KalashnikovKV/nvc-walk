# nvc-walk

Browser client of NVC Maps (wireframes B1–B4 in `../business-analysis/wireframes`): upload a capture
bundle, jobs with a status filter, build report, walk check on `collision.glb` next to the capture
frame, package download.

React 18 · React Router 7 · TanStack Query 5 · CSS Modules · three.js + Rapier · Vitest · ESLint.

## Commands

```bash
npm install
npm run dev        # http://localhost:5173; proxies /api and /t/ to nvc-service on :8000
npm run check      # typecheck, lint (incl. FSD boundaries), format check, tests
npm run build      # typecheck + dist/ (the service image serves it)
npm run api:spec   # OpenAPI from nvc-service (activate its venv first) …
npm run api:types  # … then regenerate src/shared/api/schema.d.ts
```

Sign in: `nvc-service login-link` prints a one-time link; it opens a confirmation page and signs in
only on «Войти».

## Structure — Feature-Sliced Design

```text
src/
├── app/        providers, router + session guard, global styles
├── pages/      one slice per route: login, auth-confirm, jobs, job-report, job-walk, upload, error
├── widgets/    app-layout
├── features/   upload-bundle, filter-jobs, walk-check, redeem-login
├── entities/   job (types, queries, table, metrics, frame), session
└── shared/     api client + generated schema, routes, format, UI kit
```

A layer imports only the layers below it; slices of one layer never import each other; another
slice is imported only through its `index.ts`. ESLint (`no-restricted-imports`) enforces all three.

`src/shared/api/schema.d.ts` is generated — do not edit it by hand.
`features/walk-check/model/physics.test.ts` walks a real collision mesh from the pipeline
(the former `npm run stand`).
