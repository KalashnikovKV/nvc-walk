<div align="center">

<img src=".github/assets/banner.svg" width="100%" alt="NVC Maps · web client — nvc-walk: sign in with the phone, read the build report, walk a character on the map and download the package">

[![CI](https://github.com/KalashnikovKV/nvc-walk/actions/workflows/ci.yml/badge.svg)](https://github.com/KalashnikovKV/nvc-walk/actions/workflows/ci.yml)
![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![React Router 7](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white)
![TanStack Query 5](https://img.shields.io/badge/TanStack_Query-5-FF4154?logo=reactquery&logoColor=white)
![TypeScript](https://img.shields.io/badge/-TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/-Vite-646CFF?logo=vite&logoColor=white)
![three.js](https://img.shields.io/badge/-three.js-000000?logo=threedotjs&logoColor=white)
![Rapier](https://img.shields.io/badge/-Rapier_physics-2F855A)
<br>
![Vitest](https://img.shields.io/badge/Vitest-212_tests-6E9F18?logo=vitest&logoColor=white)
![Coverage](https://img.shields.io/badge/coverage-100%25-2EA44F)
![Playwright](https://img.shields.io/badge/Playwright-3_e2e_tests-2EAD33)
![ESLint](https://img.shields.io/badge/-ESLint-4B32C3?logo=eslint&logoColor=white)
![Node.js 22](https://img.shields.io/badge/Node.js-22-5FA04E)

**[🖼️ Screens](#screens)** · **[✅ Front-end criterion](#front-end-criterion)** · **[🚀 Run](#run)** · **[⌨️ Commands](#commands)** · **[🐳 Container](#container)** · **[🏗️ Structure](#structure)**

</div>

Browser client of NVC Maps: sign in with the phone, jobs with a status filter, build report, walk
check on `collision.glb`, the capture photo next to the map drawn from the same camera
(`frame.json`), package download. Architecture, routes, state, the API it uses and the checklist of
the Front-end criterion are in [docs/frontend.md](docs/frontend.md).

React 18 · React Router 7 · TanStack Query 5 · CSS Modules · three.js + Rapier · Vitest · ESLint.

<a id="screens"></a>

## 🖼️ Screens

<p align="center">
  <img src=".github/assets/walk.gif" width="560" alt="Walk check: a character stands on the map of the sample S1, walks across it and jumps">
  <br>
  <sub><b>Walk check</b> on the sample S1: the character stands on <code>collision.glb</code>, walks from edge to edge and jumps (a shot from the demo video)</sub>
</p>

<table>
<tr>
<td width="33%" align="center" valign="top"><img src=".github/assets/web-sign-in.png" alt="Sign-in page with the QR code and the 8-character code"><br><sub>🔐 <b>Sign in</b> with the phone: QR code or typed code</sub></td>
<td width="33%" align="center" valign="top"><img src=".github/assets/web-my-maps.png" alt="My maps with the status filter"><br><sub>🗂️ <b>My maps</b> with the status filter</sub></td>
<td width="33%" align="center" valign="top"><img src=".github/assets/web-map-report.png" alt="Build report of a map with the package download"><br><sub>📊 <b>Build report</b> and package download</sub></td>
</tr>
</table>

<a id="front-end-criterion"></a>

## ✅ Front-end criterion: where each requirement is

| Requirement                                                | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Client on a modern framework                               | React 18 single-page app with TypeScript and Vite; routing with React Router 7, server state with TanStack Query 5                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Architecture diagram, user flows, tech stack justification | [docs/frontend.md](docs/frontend.md): _Architecture_ (diagram), _Routes and user flow_ (diagram), _Tech stack_, decision record with alternatives                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Component-based structure                                  | `src/screens/` one folder per screen · `src/components/` shared UI kit (Alert, Button, Dialog, Loading, PageHeader, QueryError, StatusBadge, Breadcrumbs, JobGate, AppLayout) · `src/data/` services: the typed API client `api.ts`, hooks with the business logic (`hooks/`), the 3D walk engine (`scene/`) · `src/navigation/`, `src/res/`, `src/utils/`. Screens only render; hooks are their view models                                                                                                                                                                                                                   |
| Forms with validation                                      | _Add capture_ dialog (`src/screens/MapsScreen/AddCaptureDialog.tsx`, `BundleDropzone.tsx`, `PartsChecklist.tsx`): file type, size limit, the parts inside the zip, consent; the service's own errors shown next to the form                                                                                                                                                                                                                                                                                                                                                                                                    |
| Global error handling                                      | `src/data/queryClient.ts` (one handler for every failed request and action, 401 → sign-in), router `errorElement` → `src/screens/ErrorScreen`, `QueryError` with a retry on each screen                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Loading states                                             | `Loading` component, a loading indicator while a screen's code downloads (`AppLayout`, router `hydrateFallbackElement`), `JobGate` for a map page, upload progress bar, walk loading state                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Unit tests for 3+ key components, 1–2 UI tests             | 212 tests in 35 files and 3 browser end-to-end tests, 100 % coverage (`npm run test:coverage`, report in `coverage/index.html`, also the `web-coverage-<sha>` artifact of every CI run). Components: `__tests__/components/`; services and logic: `__tests__/data/`; UI tests of whole screens through the router with a faked service: `__tests__/screens/` (sign-in, My maps, map report, walk check) and `__tests__/navigation/app.test.tsx`; end-to-end in a real browser: `e2e/flows.e2e.ts` (a reviewer builds a sample and walks the map with WebGL and the physics `.wasm`; the sign-in QR page), CI job `Browser e2e` |

> [!NOTE]
> Live site: https://nvc-maps.polandcentral.cloudapp.azure.com (the server is switched on for review
> periods). The expert gets a reviewer link to the live server with sample captures, and the video
> of the main scenarios comes with the submission.

<a id="run"></a>

## 🚀 Run

The quickest local run is the whole stack. Clone the service repository next to this one: its
compose file builds this client from `../nvc-walk`.

```bash
git clone https://github.com/KalashnikovKV/neuralVideoCartography.git
git clone https://github.com/KalashnikovKV/nvc-walk.git
cd neuralVideoCartography && cp .env.example .env && docker compose up --build
```

Then open http://localhost:8000. A fresh stack has no maps: build a sample capture or send one.
For `npm` commands use Node 22 (as in CI and the `Dockerfile`).

<a id="commands"></a>

## ⌨️ Commands

```bash
npm install
npm run dev        # http://localhost:5173; proxies /api and /t/ to nvc-service on :8000
npm run check      # typecheck, lint (incl. layer boundaries), format check, tests with coverage
npm run test:coverage  # tests only; fails below 100 %, report in coverage/index.html
npm run build && npm run test:e2e   # end-to-end in a real browser (Playwright; local Google Chrome)
npm run build      # typecheck + dist/ (served by this repo's nginx image)
npm run api:spec   # OpenAPI from nvc-service (activate its venv first) …
npm run api:types  # … then regenerate src/data/types/schema.d.ts
```

<a id="container"></a>

## 🐳 Container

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
[neuralVideoCartography](https://github.com/KalashnikovKV/neuralVideoCartography).

## 🔐 Sign in and routes

Sign in: the login page shows a QR code and an 8-character code; scan it (or type the code) in the
NVC Capture app on the phone and approve the browser there. Reviewers open the link from
`nvc-service test-link` and build one of the sample captures in their own workspace. The service
team's one-time link (`nvc-service login-link`) opens a confirmation page and signs in only on
**Continue**.

Routes (`src/res/routes.ts`): `/login` · `/maps` (My maps, _Add capture_ dialog for phone
sessions, samples for reviewers) · `/maps/:jobId` (report, package download) ·
`/maps/:jobId/walk` · `/auth/:token` (team link) · `/privacy` (what is stored and for how long). Any
other address goes to My maps.

```mermaid
flowchart LR
    login["🔐 /login<br/>QR code or 8-character code"] -- "the phone approves" --> maps
    team["🔗 /auth/:token<br/>team link, Continue"] --> maps
    reviewer["🧪 reviewer link<br/>nvc-service test-link"] --> maps
    maps["🗂️ /maps<br/>My maps · Add capture · samples"] --> report["📊 /maps/:jobId<br/>report · package download"]
    report --> walk["🚶 /maps/:jobId/walk<br/>walk check"]
    other["any other address"] -.-> maps
    privacy["🛡️ /privacy<br/>what is stored, how long"]
```

<a id="structure"></a>

## 🏗️ Structure

The same layout as the phone app ([nvc-capture](https://github.com/KalashnikovKV/nvc-capture)): what a file is decides
where it lives.

```text
src/
├── main.tsx, App.tsx      entry; React Query and the router
├── navigation/            router.tsx (screens loaded on first visit), RequireSession
├── screens/               SignInScreen, TeamLinkScreen, PrivacyScreen, MapsScreen, MapScreen,
│                          WalkScreen, ErrorScreen; components used by one screen live in its folder
├── components/            shared UI: Alert, Breadcrumbs, Button, Dialog, JobGate, Loading,
│   └── layouts/           PageHeader, QueryError, StatusBadge; AppLayout
├── data/                  api.ts (ApiClient + the api facade), queryKeys, queryClient, jobs,
│   │                      captureBundle, walkCheck, pairing (PairingSession)
│   ├── hooks/             React Query hooks
│   ├── scene/             three.js + Rapier: stage, character, mannequin, input, trimesh, walk, capture view
│   └── types/             API types (aliases of the generated schema.d.ts), bundle, walk, pairing
├── res/                   constants.ts, routes.ts (RoutePath and the links built from it),
│                          styles/ (global, tokens, visuallyHidden)
└── utils/                 format, readZipEntries, useNow
__tests__/                 by layer, with setup.ts and fixtures/
```

```mermaid
flowchart LR
    navigation["🧭 navigation"] --> screens["🖼️ screens"] --> components["🧱 components"] --> data["🔌 data"] --> utils["🛠️ utils"] --> res["🎨 res"]
```

<sub>An arrow means “may import”: a layer imports only the layers below it.</sub>

- A layer imports only the layers below it (res → utils → data → components → screens →
  navigation), another layer only through its `index.ts`, and inside a layer by relative paths.
  ESLint (`no-restricted-imports`) enforces all three.
- Allowed deep imports: `@/data/hooks`; `@/data/scene`, kept out of the data barrel so three.js and
  Rapier load only with the walk screen. `screens/` has no barrel: every screen is its own chunk.
- A component folder holds `Name.tsx` (with its props type) and `Name.module.css`, and a `.ts` file
  for runtime values (`AlertTone`, `ButtonVariant`); a screen keeps the props types of its several
  files in `NameScreen.types.ts`.
- `src/data/types/schema.d.ts` is generated — do not edit it by hand.
- `__tests__/data/scene/physics.test.ts` walks a real collision mesh from the pipeline.

---

<div align="center">
<sub><b>NVC Maps</b> · <a href="https://github.com/KalashnikovKV/nvc-capture">📱 nvc-capture</a> · <a href="https://github.com/KalashnikovKV/neuralVideoCartography">⚙️ neuralVideoCartography</a> · <b>🌐 nvc-walk</b></sub>
</div>
