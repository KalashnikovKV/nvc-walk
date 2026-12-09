# Criterion: Front-end

The browser client of NVC Maps. A person who captured a place with the phone app signs in here,
watches the map being built, reads its report, walks the map with a character and downloads the
package for a game engine. The capture screen itself is the phone app ([nvc-capture](https://github.com/KalashnikovKV/nvc-capture)), the
other half of this criterion.

## Architecture Decision Record

### Status

**Status:** Accepted

**Date:** 2026-11-16

### Context

The map is built on a server from a capture that only an iPhone with LiDAR can record, but it is
checked and downloaded on a computer: the walk wants a large 3D view, and the package goes into
a game project that lives there. A phone or a tablet can still walk a map, with an on-screen stick. So the client has to:

- sign a computer in without an account, since the phone is the only identity a user has;
- show a build that takes about a minute without the user reloading the page;
- run a physics walk on the collision mesh in the browser, with no engine installed;
- stay small for the screens that do not need 3D.

### Decision

A single-page application in React 18 and TypeScript, built with Vite. The code is split into
six layers, each importing only the layers below it. Server state lives in TanStack Query; the
3D walk (three.js and the Rapier physics engine) is a separate chunk loaded with its screen.

### Alternatives Considered

| Alternative                        | Pros                                 | Cons                                                                            | Why Not Chosen                                                                         |
| ---------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Server-rendered pages from the API | No build step, one deployable        | A 3D walk and live build status still need a script on every page               | The interactive part is most of the client                                             |
| Angular                            | Modules, DI and forms out of the box | Larger first bundle; the phone app is React Native, so nothing would be shared  | One language of components for both clients; the same folder layout in both            |
| Redux Toolkit for all state        | One store, time-travel debugging     | Every request needs hand-written loading, error, cache and polling code         | All shared state here is server data; TanStack Query does exactly that with less code  |
| Feature-Sliced Design              | Strict slices and public APIs        | Many near-empty folders for six screens; unlike the layout of the phone app     | Layers by kind of file give the same import rules with a tree that is read at a glance |
| react-three-fiber for the walk     | Declarative scene in JSX             | A render loop tied to React; the walk steps physics 60 times a second by itself | The scene is plain classes and functions, testable without React and without a GPU     |

### Consequences

**Positive:**

- The first bundle is 286 KB (93 KB gzipped); three.js and Rapier, 2.2 MB (walk screen 598 KB, physics 175 KB, its .wasm 1.4 MB), load only on the walk
  screen, and the QR library only on the sign-in page.
- A screen never talks to `fetch`: one `ApiClient` turns every failure into an `ApiError`, and
  one policy in `createQueryClient` handles a lost session and logs the rest.
- Layer rules are checked by ESLint on every commit, so the structure cannot drift.
- Everything is covered by tests, the 3D walk included (`npm run test:coverage`: 100 %).

**Negative:**

- TanStack Query is one more concept to learn than plain `useEffect` requests.
- The walk chunk is large: the first visit to the walk screen waits for 2.2 MB.

**Neutral:**

- There is no global client store. See _State management_ below for why none is needed.

## Implementation Details

### Project Structure

```text
src/
├── main.tsx, App.tsx    entry; React Query and the router
├── navigation/          router.tsx (lazy screens), RequireSession (guard)
├── screens/             one folder per screen, with the components only that screen uses
│   ├── SignInScreen/    QR code and code that connect this computer to the phone
│   ├── TeamLinkScreen/  one-time link from the NVC Maps team
│   ├── PrivacyScreen/   what is stored and for how long, open without a session
│   ├── MapsScreen/      list, status filter, upload dialog, sample captures for reviewers
│   ├── MapScreen/       build status, report, download
│   ├── WalkScreen/      walk check, capture photo against the map
│   └── ErrorScreen/     error boundary of the router
├── components/          shared UI kit: Alert, Breadcrumbs, Button, Dialog, JobGate, Loading,
│   └── layouts/         PageHeader, QueryError, StatusBadge; AppLayout
├── data/                everything that is not UI
│   ├── api.ts           ApiClient and the `api` facade
│   ├── queryClient.ts   one error policy for every request
│   ├── hooks/           React Query hooks (session, jobs, upload, capture camera, pairing)
│   ├── scene/           three.js + Rapier: the walk and the map from the capture camera
│   └── types/           API types generated from OpenAPI, domain types
├── res/                 constants, routes.ts (addresses), design tokens, global styles
└── utils/               formatting, zip reader, logger, useNow
__tests__/               the same layers, plus fixtures
```

A shared component is one folder: `Name.tsx` with its props type, `Name.module.css`, and a
`.ts` file beside it only for runtime values (`AlertTone`, `ButtonVariant`), which a `.tsx`
may not export next to a component. Components have no `index.ts`: `src/components/index.ts`
re-exports from the files. A screen keeps the props types of its several files in
`NameScreen.types.ts`.

### Architecture

A layer imports only the layers to its right, and another layer only through its `index.ts`:

```mermaid
flowchart LR
  navigation --> screens --> components --> data --> utils --> res
  navigation -.-> components
  screens -.-> data
```

How the parts work together at run time:

```mermaid
flowchart TB
  subgraph Browser
    Router["navigation: router + RequireSession"]
    Screens["screens: SignIn · Maps · Map · Walk"]
    Kit["components: UI kit, JobGate, AppLayout"]
    Hooks["data/hooks: useJobs, useJob, useSession, useUploadCapture …"]
    Cache[("TanStack Query cache: server state")]
    Client["data/api: ApiClient + api facade"]
    Scene["data/scene: three.js + Rapier (own chunk)"]
  end
  Service["nvc-service REST API"]

  Router --> Screens --> Kit
  Screens --> Hooks --> Cache --> Client -->|"same-origin, session cookie"| Service
  Screens --> Scene -->|"map.glb, collision.glb"| Service
  Cache -.->|"401 anywhere: session is asked again"| Router
```

### Routes and user flow

Six routes, declared once in `src/res/routes.ts`; links are built from the same
patterns with React Router's `generatePath`, so a link cannot point to a route that does not
exist. Every screen is loaded on first visit.

| Route               | Screen         | Needs a session |
| ------------------- | -------------- | --------------- |
| `/login`            | SignInScreen   | no              |
| `/privacy`          | PrivacyScreen  | no              |
| `/auth/:token`      | TeamLinkScreen | no              |
| `/maps`             | MapsScreen     | yes             |
| `/maps/:jobId`      | MapScreen      | yes             |
| `/maps/:jobId/walk` | WalkScreen     | yes             |

```mermaid
flowchart LR
  Start(["Any address"]) --> Guard{"Signed in?"}
  Guard -- no --> Login["/login · QR code and code"]
  Login -- "phone approves" --> Maps
  Login -- "Privacy" --> Privacy["/privacy · what is stored"]
  Reviewer(["Reviewer link /t/…"]) --> Maps
  Guard -- yes --> Maps["/maps · My maps"]
  Maps -- "add a capture file / build a sample" --> Map
  Maps -- "open a map" --> Map["/maps/:jobId · status and report"]
  Map -- "ready" --> Walk["/maps/:jobId/walk · walk check"]
  Map -- "ready" --> Download(["package.zip"])
  Walk --> Map
  Map --> Maps
  Maps -- "Sign out" --> Login
  Map -. "session ended (401)" .-> Login
```

The full scenarios with their error branches are in the UX specification:
[docs/ux/NVC-Maps-UX-Specification.pdf](https://github.com/KalashnikovKV/neuralVideoCartography/blob/main/docs/ux/NVC-Maps-UX-Specification.pdf).

### State management

| State                                   | Where it lives                        | Why                                                                                                         |
| --------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Session, jobs, samples, capture camera  | TanStack Query cache (global)         | It is the server's data: cached, shared between screens, polled                                             |
| Status filter of the list               | The address, `?status=`               | A filtered list can be bookmarked and survives a reload                                                     |
| Open dialog, chosen file, consent, mode | `useState` in the component           | Nobody else reads it                                                                                        |
| Pairing with the phone                  | `PairingSession` class + `usePairing` | A timed protocol, tested without React                                                                      |
| Walk progress                           | `WalkTracker` class + `useWalk`       | Produced 60 times a second by the physics loop, reported at most 5 times a second, and only when it changed |

A client store (Redux, Zustand) is not used because there is no client-only state shared
between screens: everything two screens both need comes from the server and is already in the
query cache under one key (`src/data/queryKeys.ts`). A store would hold copies of that data and
need code to keep the copies fresh.

### API the client works with

The contract is `openapi/nvc-service.json` (OpenAPI 3.1), exported from the service with
`npm run api:spec`; `npm run api:types` generates `src/data/types/schema.d.ts` from it, so a
change of the API that the client does not follow fails the type check. With `NVC_API_DOCS=1`
the service also serves the interactive documentation at `/api/docs`.

| Call                               | Method and path                   | Used for                              |
| ---------------------------------- | --------------------------------- | ------------------------------------- |
| `api.session.get`                  | `GET /api/session`                | Who is signed in                      |
| `api.session.end`                  | `DELETE /api/session`             | Sign out                              |
| `api.session.redeemTeamLink`       | `POST /api/auth/redeem`           | Sign in with a one-time team link     |
| `api.pairing.start`                | `POST /api/pairings`              | A QR code and a code for the phone    |
| `api.pairing.claim`                | `POST /api/pairings/claim`        | Has the phone approved this computer? |
| `api.jobs.list`                    | `GET /api/jobs?status=`           | My maps, filtered                     |
| `api.jobs.get`                     | `GET /api/jobs/{id}`              | One map: status and report            |
| `api.jobs.upload`                  | `POST /api/jobs` (multipart)      | Send a capture zip, with progress     |
| `api.jobs.fileUrl`, `captureFrame` | `GET /api/jobs/{id}/files/{name}` | Meshes, the capture photo, the zip    |
| `api.samples.list`, `build`        | `GET`, `POST /api/samples…`       | Sample captures for reviewers         |

Request and answer of one call:

```http
GET /api/jobs/job_284cfee736eb HTTP/1.1
Cookie: nvc_session=…   (over HTTPS the service names it __Host-nvc_session; the client never reads it)

HTTP/1.1 200 OK
{
  "id": "job_284cfee736eb",
  "label": null,
  "status": "success",
  "method": "metric_depth_fusion",
  "reason": null,
  "metrics": {
    "visual_triangles": 10298,
    "collision_triangles": 2557,
    "map_bytes": 211184,
    "collision_bytes": 47404,
    "zone_m": [0.8, 0.8],
    "height_m": 0.228,
    "coverage": 0.95,
    "frame_count": 48,
    "warnings": []
  },
  "created_at": "2026-11-19T15:00:13.059558Z",
  "finished_at": "2026-11-19T15:00:25.460459Z"
}
```

Errors have three shapes, and `toApiError` turns each into an `ApiError` with the status and the
words for the user:

- Most errors: `{ "detail": "words for the user" }`. The client shows the text as it is.
- A rejected capture zip (400): `{ "detail": { "message": "…", "missing": [...] } }`. The client
  shows `message`; the list of missing parts is not used, because the dialog already checks the
  zip before the upload.
- A request the service cannot parse (422, FastAPI validation): `{ "detail": [ … ] }`, a list. The
  client does not read it and shows a general text, "NVC Maps did not answer. Try again in a
  moment."

A 401 never reaches the screen as text: the error policy below ends the session instead.

### Key Implementation Decisions

| Decision                                                 | Rationale                                                                                                                                                                                                                                 |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ApiClient` with an injected transport                   | Tests hand in a fake `fetch`; the global one is never patched                                                                                                                                                                             |
| One error policy in `createQueryClient`                  | A 401 from any request ends the session in one place; every other failure is logged with its key                                                                                                                                          |
| `JobGate` render-prop component                          | Both map screens load a job the same way: loading, error with the way back, then the screen                                                                                                                                               |
| Table of outcomes per status (`Record<JobStatus, …>`)    | A status the service adds later does not compile until it has words for the user                                                                                                                                                          |
| Enums as `as const` objects with a type of the same name | Values from the API are assignable without a cast; no `enum` code at run time                                                                                                                                                             |
| The capture zip is checked before the upload             | Size and the list of files are read locally, so a wrong file is not sent for minutes first                                                                                                                                                |
| Scene code without React (`createWalk`, `Character`)     | Runs in tests on the real collision mesh from the pipeline, with only the WebGL renderer replaced                                                                                                                                         |
| Design tokens in CSS custom properties, CSS Modules      | One palette for light and dark themes; styles cannot leak between components                                                                                                                                                              |
| A stick on touch screens (`Joystick`, `createStick`)     | With `(pointer: coarse)` the walk shows a stick and the hint changes; keys and stick add up                                                                                                                                               |
| A frame step is never below zero (`createWalk`)          | The first frame of a page opened directly is stamped before the scene existed; a negative step threw the character through the map                                                                                                        |
| The character appears above `map.glb` (`createWalk`)     | The collision mesh may hold the invisible walls on the edges of the zone, a metre high: above them the character would drop a metre                                                                                                       |
| A wooden mannequin over the capsule (`createMannequin`)  | Only what is seen changes: the physics stays the capsule. Spheres and capsules, no model file to load or license; scaled to the character's height, it turns where it goes, swings its limbs with the speed and tucks its legs in the air |
| Jumps: Space, or the round button on a touch screen      | Half the character's height, one jump per press, only from where something holds it up (the engine does not call a steep crack ground); a ceiling ends the jump                                                                           |

### Code Examples

One policy for every failed request (`src/data/queryClient.ts`):

```ts
const onError = (error: unknown, key: QueryKey | undefined) => {
  if (hasStatus(error, 401)) {
    // The session query itself answers 401 on the sign-in page: nothing more to do there.
    if (!isSessionQuery(key)) void client.resetQueries({ queryKey: queryKeys.session })
    return
  }
  logger.error(`Request ${JSON.stringify(key ?? 'without a key')} failed`, error)
}
```

A screen that needs a job (`src/screens/MapScreen/MapScreen.tsx`):

```tsx
export function MapScreen() {
  const { jobId = '' } = useParams()
  return <JobGate jobId={jobId}>{(loaded) => <MapReport {...loaded} />}</JobGate>
}
```

### Tech stack

| Choice                          | Why                                                                                                   |
| ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| React 18 + TypeScript (strict)  | The phone app is React Native: the same component model, hooks and folder layout in both              |
| Vite 6                          | Dev server with a proxy to the API, code splitting by `import()`, small config                        |
| React Router 7 (data router)    | Lazy routes, a route-level error boundary, layout routes for the session guard                        |
| TanStack Query 5                | Cache, polling while a map builds, retries, invalidation after an upload                              |
| three.js + Rapier (WASM)        | The same GLB files and trimesh collision a game engine uses, checked in the browser                   |
| CSS Modules + custom properties | No runtime styling library; the CSP forbids inline styles                                             |
| Own UI kit, no UI library       | Nine components and a layout cover the client; a library would add more to the bundle than they weigh |
| Vitest + Testing Library        | The same config as Vite; tests describe what the user sees                                            |
| Playwright                      | End-to-end in a real browser on the built site: WebGL, the physics `.wasm`, the main flows            |
| ESLint, Prettier                | Layer rules, accessibility rules (`jsx-a11y`), hooks rules, no `console` outside the logger           |

## Requirements Checklist

### Minimum

| #   | Requirement                                                | Status | Evidence/Notes                                                                                                                                                                             |
| --- | ---------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | SPA on a modern framework                                  | ✅     | React 18, one `index.html`, client-side routing                                                                                                                                            |
| 2   | Architecture diagram, approach, API docs, user flow, stack | ✅     | This document                                                                                                                                                                              |
| 3   | Components, pages, services/hooks separated                | ✅     | `components/`, `screens/`, `data/` + `data/hooks/`                                                                                                                                         |
| 4   | Routing, at least 3–4 routes                               | ✅     | 6 routes, `src/navigation/router.tsx`                                                                                                                                                      |
| 5   | Local and global state, or why not needed                  | ✅     | _State management_ above                                                                                                                                                                   |
| 6   | Clear project structure                                    | ✅     | _Project Structure_ above; enforced by ESLint                                                                                                                                              |
| 7   | Real API, typed, centralized requests                      | ✅     | `ApiClient`, types generated from OpenAPI                                                                                                                                                  |
| 8   | Error handling and loading states                          | ✅     | `Loading`, `QueryError`, `JobGate`; upload progress bar                                                                                                                                    |
| 9   | Bundler                                                    | ✅     | Vite                                                                                                                                                                                       |
| 10  | Component-based UI, reusable and layout components         | ✅     | 9 shared components + `AppLayout`                                                                                                                                                          |
| 11  | Controlled form with validation                            | ✅     | `AddCaptureDialog`: file type, size, parts of the capture, consent; errors of the service shown                                                                                            |
| 12  | List, with filtering                                       | ✅     | `JobList`, `StatusFilter` (in the address)                                                                                                                                                 |
| 13  | Responsive layout, desktop and mobile                      | ✅     | Breakpoints at 520, 640, 800, 860 px; relative units                                                                                                                                       |
| 14  | ESLint + Prettier                                          | ✅     | `npm run lint`, `npm run format:check`, both in CI                                                                                                                                         |
| 15  | Basic logging                                              | ✅     | `src/utils/logger.ts`: failed requests, a screen that broke, a walk or pairing that failed                                                                                                 |
| 16  | Global error handler                                       | ✅     | Router `errorElement` (`ErrorScreen`) for screens; `QueryCache`/`MutationCache` for requests                                                                                               |
| 17  | Clear error messages                                       | ✅     | The service's own words in an `Alert`, always with _Try again_ or _Reload page_                                                                                                            |
| 18  | 401 / 403 / 404 / 500 handled                              | ✅     | 401: back to sign-in; 403, 404: message and the way back; 5xx and offline: two retries, then message                                                                                       |
| 19  | Unit tests for 3+ components or services                   | ✅     | 212 tests in 35 files                                                                                                                                                                      |
| 20  | Integration tests                                          | ✅     | Whole-app tests through the router with a faked service (`__tests__/screens`, `__tests__/navigation`); end-to-end in a real browser: `e2e/flows.e2e.ts` (Playwright, CI job `Browser e2e`) |
| 21  | No tokens in code, no unhandled API errors, no `any`       | ✅     | The session is an httpOnly cookie; `no-explicit-any` in ESLint                                                                                                                             |
| 22  | No inline styles without a reason                          | ✅     | One, in `CaptureCompare`: the frame takes the proportions of the photo, known at run time                                                                                                  |

### Maximum

| Direction               | Requirement                     | Status | Evidence/Notes                                                                                                                          |
| ----------------------- | ------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Advanced architecture | Lazy loading of routes          | ✅     | Every screen is `lazy` in `router.tsx`                                                                                                  |
| 1 Advanced architecture | Layered (clean) architecture    | ✅     | Six layers, dependency rule checked by `no-restricted-imports`                                                                          |
| 1 Advanced architecture | Micro frontends, BFF            | ❌     | One team and six screens: nothing to split                                                                                              |
| 3 Performance           | Code splitting and lazy loading | ✅     | First bundle 286 KB; on demand: walk screen 598 KB, physics 175 KB + its .wasm 1.4 MB (loaded in parallel with the map), QR chunk 26 KB |
| 3 Performance           | Memoization                     | ✅     | Query cache; the walk scene is rebuilt only when the map's URLs change                                                                  |
| 3 Performance           | Bundle size analysis            | ✅     | Sizes above are from `npm run build`                                                                                                    |
| 3 Performance           | Lighthouse report               | ✅     | Phone 96–100, computer 100 (live site); accessibility 100, best practices 96, SEO 100 (`docs/lighthouse/`)                              |
| 3 Performance           | Web Workers                     | ❌     | Physics runs in WASM on the main thread                                                                                                 |
| 4 Advanced UI/UX        | Custom component kit            | ✅     | `src/components`, tokens in `src/res/styles/tokens.css`                                                                                 |
| 4 Advanced UI/UX        | Data visualization              | ✅     | The 3D map with a physics walk; the map from the capture camera over the photo                                                          |
| 4 Advanced UI/UX        | Dark and light theme            | ✅     | Follows the system setting (`prefers-color-scheme`)                                                                                     |
| 4 Advanced UI/UX        | Accessibility: ARIA, keyboard   | ✅     | `jsx-a11y` rules, live regions, native `<dialog>`, the walk on the keyboard or with a touch stick                                       |
| 4 Advanced UI/UX        | Animations                      | ❌     | Not needed by any scenario                                                                                                              |

**Legend:** ✅ implemented · ⚠️ partial · ❌ not implemented

## Known Limitations

| Limitation                            | Impact                                           | Potential Solution                                      |
| ------------------------------------- | ------------------------------------------------ | ------------------------------------------------------- |
| The theme follows the system only     | No switch in the page                            | A toggle that sets a `data-theme` attribute on `<html>` |
| Errors are logged to the console only | A failure on a user's computer is not seen by us | Send from `logger.error` to an error service            |
| Physics on the main thread            | A very slow computer drops frames while walking  | Step Rapier in a Web Worker                             |

## References

- `README.md` — commands, container, sign-in
- `openapi/nvc-service.json` — the API contract
- [neuralVideoCartography/docs/ux/NVC-Maps-UX-Specification.pdf](https://github.com/KalashnikovKV/neuralVideoCartography/blob/main/docs/ux/NVC-Maps-UX-Specification.pdf) — scenarios, screens, navigation
- [nvc-capture](https://github.com/KalashnikovKV/nvc-capture) — the capture screen on the phone
