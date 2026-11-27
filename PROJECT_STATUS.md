# DigiJockeys Office — Project Status and Engineering Handoff

Last audited: 2026-11-28. This file is the internal implementation handoff. It is based on the current repository; it does not rely on prior conversation history.

## 1. Project objective

DigiJockeys Office is a remote, read-only AI Operations Center for verified Hermes Agent, 9Router, VPS, task, schedule, session, activity, file, log, and usage data. The browser must never access privileged VPS services, local files, Hermes CLI, or a shell. Missing values remain unavailable/unknown and are never represented as zero or healthy without evidence.

## 2. Current architecture

| Layer | Current implementation | Boundary/status |
|---|---|---|
| Next.js frontend | App Router dashboard deployed locally; Vercel is the target | No production project, URL, or deployment configured |
| FastAPI backend | Separate application with health/metadata routes, typed contracts, collector foundation | Only the API process and public capability metadata are served |
| Supabase | Local migration/configuration, Next.js SSR helpers, optional backend repository | No migration applied to a project and no monitoring rows confirmed |
| VPS/monitoring | Collector interfaces and internal orchestration | VPS, Hermes, and 9Router collectors remain unconfigured |
| Data path | Future authenticated collector and normalized snapshot path | No private monitoring endpoint, tunnel, Realtime path, or frontend snapshot query |

The intended remote architecture is Next.js on Vercel, Supabase for authenticated history, and a least-privilege FastAPI collector near Hermes/9Router on the VPS, reachable over a private transport such as Cloudflare Tunnel. Tunnel access alone is not caller authentication.

## 3. Technology stack

- Next.js 16 App Router, React 19, TypeScript 6, Tailwind CSS 4, CSS Modules, Geist.
- Lucide React, Motion for React, Three.js, React Three Fiber, Drei, Recharts (installed; not used to draw unsupported metrics).
- Supabase JS/SSR clients, PostgreSQL migration and RLS, FastAPI, Pydantic, pytest, Ruff.
- npm is the frontend package manager. Python backend tooling is defined in `backend/pyproject.toml` and `backend/requirements.txt`.

## 4. Phase 1 status — Completed

The existing root is the intended project. The Next.js App Router, TypeScript, lint/typecheck/build scripts, npm lockfile, and source structure are present. This phase was not recreated during the current work.

## 5. Phase 2 status — Completed

Responsive dashboard shell, sidebar navigation for the ten required sections, Sage Green Overview, system status, unavailable metrics, agent summary, activity/schedule empty states, and Light/Dark/System theme selection are implemented. Overview values are explicitly unavailable while sources are disconnected.

## 6. Phase 3 status — Implemented locally

The Virtual Office includes two floors, a 2D SVG plan, dynamically imported 3D scene, WebGL/reduced-motion/low-power fallback, floor and room selection, neutral unassigned desks, an accessible information panel, and camera controls. No agent is assigned to a workstation. The 3D code is lazy-loaded only on the Virtual Office route. A temporary headless Edge run verified 2D room/floor selection, reduced-motion fallback, and actual software-WebGL 3D rendering. Zoom, pan, reset, floor switching, and panel arrow-key tabs responded. The browser harness was temporary and was not added as a dependency or committed test suite.

## 7. Phase 4.1 status — Completed locally

FastAPI app factory, versioned health/metadata routes, typed Pydantic response/source contracts, bounded request safety, CORS policy, safe errors, correlation IDs, redacted structured logging, and independent source collector interfaces exist. Health reports the API process only.

## 8. Phase 4.2 status — Foundation implemented locally

Implemented locally: append-only `public.monitoring_snapshots` migration, RLS/grants/immutability trigger, pgTAP test file, Supabase CLI config, Next.js browser/server SSR clients and session refresh helper, and fixed-table backend repository for bounded append/history reads.

Not connected: no remote project migration has been applied, no snapshot query is exposed, no snapshot is confirmed stored, signup/provider/trusted account provisioning has not been selected, and Realtime is disabled. Docker is required for local Supabase pgTAP testing; the Docker CLI is unavailable in the current environment, so the migration and pgTAP suite were not run against a database.

## 9. Phase 4.3 status — Implemented locally and backend-verified

Implemented: validated collector registry, typed snapshot normalization, UTC timestamp handling, freshness evaluation, bounded async orchestration, duplicate-run prevention, per-source metrics, independent persistence outcomes, and an optional process-local scheduler. Scheduler defaults off, has no immediate startup collection, and only starts loops for explicitly configured collectors. The existing VPS, Hermes, and 9Router adapters remain interface-only and unconfigured.

The backend suite was run in this task: **88 passed**. Ruff check passed, Ruff format check passed, and `pip check` reported no broken requirements. These offline tests use local fixtures/mocks; they do not verify a target VPS or external source. No collection route was added. Internal orchestration is not exposed to the browser or through HTTP.

## 10. Frontend implementation status

The current frontend has a responsive shell, active route navigation, global theme dropdown, Overview summary, 2D/3D Virtual Office, route-specific empty/unavailable views for Agents, Tasks, Schedules, Activity, Memory & Files, Logs, Usage & Costs, and Settings, plus dashboard error/not-found/loading UI.

The non-Overview routes are UI foundations, not live monitoring pages. The task workflow labels requested by the product are shown as targets only; source ordering/status support has not been verified. Search/filtering, live schedule calendar, activity/log retrieval, file browsing, and charts are intentionally not represented as working against a nonexistent data source. Settings can change the local theme; refresh and access preferences are shown as unavailable/not configured. No dashboard action mutates monitored services.

The 9Router source ID used by the frontend is `ninerouter`, matching the backend registry. Source connectivity, service health, agent activity, and freshness remain distinct concepts.

## 11. Backend implementation status

Current registered API routes:

- `GET /api/v1/health` — process health only.
- `GET /api/v1/metadata` — public backend capability/integration readiness metadata.

Success envelope: `{ "data": ..., "request_id": "..." }`, plus `X-Request-ID`. Errors return a generic safe code/message and server request ID. No monitoring source snapshots, private monitoring API, manual collection, shell, arbitrary-file, or agent-control route is registered.

Collectors and orchestration live under `backend/app/collectors/`; DTOs are in `backend/app/schemas/monitoring.py`; the optional snapshot repository is in `backend/app/db/repository.py`; lifecycle/API setup is in `backend/app/main.py`.

## 12. Supabase connection status

The ignored local root `.env` currently has non-empty `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` variables. Their values were not copied into docs or output. This indicates local public client configuration exists, but no successful Auth/database connection was tested in this task. No sign-in UI, dashboard route guard, private snapshot query, or Realtime subscription exists. `DJ_SUPABASE_URL` and `DJ_SUPABASE_SERVICE_ROLE_KEY` are not configured in the backend workspace. No production migration was run.

The migration currently allows authenticated users to read all rows and grants the backend service role select/insert on the snapshot table only. The service role bypasses RLS; keep it in backend-only secret storage. Choose and verify trusted account provisioning and the complete intended access scope before private records are inserted.

## 13. VPS integration status — Not implemented; requires external verification

No VPS host, distribution/version, credentials, collector deployment, Cloudflare Tunnel, or infrastructure source was accessed or configured. The VPS collector is a schema/interface only. Verify the real target host and fixed read-only telemetry interface before implementation.

## 14. Hermes integration status — Not implemented; requires external verification

No Hermes version, CLI, API, profile, session, task, schedule, memory, file, or log source was inspected or queried. The Hermes collector is an unconfigured interface. Verify supported read-only operations and response schemas on the target VPS before adapter work.

## 15. 9Router integration status — Not implemented; requires external verification

No 9Router version, endpoint, telemetry, provider/model data, key, or request record was inspected or queried. The 9Router collector is an unconfigured interface. Verify official read-only telemetry and its source semantics before implementation.

## 16. Realtime status — Not implemented

Realtime is disabled in `supabase/config.toml`. There is no publication/subscription or frontend Realtime client. If enabled later, verify publication membership and enforce authenticated row access.

## 17. Authentication and authorization status — Foundation only

Supabase SSR browser/server client helpers and `proxy.ts` claim refresh are present when public config exists. There is no sign-in provider/UI, route protection, user provisioning policy, role/tenant model, FastAPI JWT verification, or collector request authentication. **Dashboard routes are currently public.** This is acceptable only while the UI contains no confidential monitoring data; implement and test access control before adding private data.

## 18. Environment variables

Frontend root `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase URL; public by design.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — publishable client key; RLS still applies.
- `DJ_MONITORING_API_BASE_URL` — optional server-only base URL for current public health/metadata GET routes; the client is not called by pages.

Backend `backend/.env.example` documents `DJ_ENVIRONMENT`, `DJ_API_BASE_PATH`, `DJ_CORS_ALLOWED_ORIGINS`, `DJ_LOG_LEVEL`, collection timeout/concurrency/scheduler/interval/freshness settings, request size/rate guard, and optional backend-only `DJ_SUPABASE_URL`, `DJ_SUPABASE_SERVICE_ROLE_KEY`, and Supabase timeouts. Keep secrets out of `NEXT_PUBLIC_*`, Git, API metadata, logs, and this document.

## 19. Important directories and entry points

| Path | Role |
|---|---|
| `src/app/layout.tsx` | Geist root layout and app metadata |
| `src/app/(dashboard)/layout.tsx` | Shared dashboard shell |
| `src/app/(dashboard)/overview/page.tsx` | Overview route |
| `src/app/(dashboard)/[section]/page.tsx` | Other section routes and metadata |
| `src/components/layout/dashboard-shell.tsx` | Sidebar, mobile navigation, breadcrumbs, global theme control |
| `src/components/dashboard/overview-dashboard.tsx` | Overview sections |
| `src/components/dashboard/section-landing.tsx` | Route-specific truthful page states and Settings |
| `src/components/virtual-office/virtual-office-page.tsx` | 2D/3D Virtual Office UI and controls |
| `src/components/virtual-office/scene/office-scene.tsx` | Lazy-loaded R3F scene |
| `src/lib/api/` | Server-only health/metadata client and wire types |
| `src/lib/supabase/` | Optional Supabase SSR/session helpers |
| `backend/app/main.py` | FastAPI app/lifecycle |
| `backend/app/api/routes/` | Public health and metadata routes |
| `backend/app/collectors/` | Collector interfaces and Phase 4.3 orchestration |
| `backend/app/db/repository.py` | Fixed-table Supabase snapshot repository |
| `supabase/migrations/` | Snapshot schema, RLS and append-only constraints |

## 20. API contracts

The frontend `src/lib/api/client.ts` makes only fixed GET requests to `/api/v1/health` or `/api/v1/metadata`, validates their response shape, disables response caching, enforces a five-second timeout, and maps unauthorized, timeout, unavailable, invalid-response, and generic HTTP failures to safe messages. It is server-only and has no configured URL by default. No route currently invokes it.

`src/lib/api/types.ts` mirrors the current envelopes and normalized source/freshness/provenance DTO vocabulary. These snapshot DTO types do not establish a served endpoint. Planned source/history routes are not in OpenAPI and must not be assumed available. Do not add a private monitoring route until caller authentication and authorization are implemented.

## 21. Security requirements

- The browser must never call Hermes, shell commands, VPS files, or privileged service interfaces.
- Use fixed, allowlisted collector reads with finite timeouts, bounded output, typed validation, safe redaction, and least privilege.
- Authenticate and authorize every private API request; a tunnel is only transport.
- Keep `.env*` out of Git except placeholder `.env.example` files. Never expose the Supabase service role, database password, VPS/SSH/tunnel credential, Hermes token, 9Router key, or private certificate.
- Apply Supabase RLS and confirm the access model before inserting private data.
- Preserve unknown, unavailable, stale, error, null, and verified zero as separate meanings. Keep gateway status distinct from agent state.
- File browsing, logs, task/schedule pages, and settings remain read-only. Dashboard preferences cannot alter monitored services.

## 22. Known limitations

- No collector is configured and no real source telemetry has been observed.
- Dashboard routes have no authentication guard; Supabase helpers alone do not protect them.
- No private monitoring endpoint, frontend snapshot fetch, stale last-known-good UI, Realtime, or persistent history UI exists.
- UI search/filter/detail/chart/calendar behavior depending on actual records remains pending source contract verification.
- No local Supabase migration or pgTAP run was performed in this task because the Docker CLI is unavailable.
- No reusable automated browser-testing package is present. A temporary headless Edge/CDP check found no horizontal overflow on all ten routes at 1440px, 768px, and 390px widths; it also checked Light/Dark/System selection and system preference changes, mobile navigation/Escape, 2D selection, 3D rendering/controls, reduced motion, and office panel arrow-key tabs. These checks are not yet a committed regression suite.
- No Vercel project/domain/deployment is configured. `robots.txt` disallows indexing but is not access control.
- `package.json` declares ISC but no `LICENSE` file exists; confirm the license/copyright holder before GitHub publication.

## 23. Remaining work

1. Decide authentication provider, trusted account provisioning, and dashboard route protection.
2. Verify Supabase RLS policy and run migrations/pgTAP against a local database, then the reviewed target project.
3. Verify target VPS, Hermes, and 9Router versions and fixed read-only interfaces externally.
4. Implement a least-privilege VPS adapter first; keep all source adapters disabled until independently verified.
5. Add authenticated snapshot read APIs and service-to-service/user authorization before UI data fetching.
6. Map verified task, schedule, activity, file, log, and usage DTOs to read-only filtering/details and freshness UI.
7. Run real browser checks at desktop/tablet/mobile sizes, themes, keyboard, reduced motion, WebGL and 2D fallback.
8. Configure production secrets, ingress, Vercel project, and security review; do not deploy from this handoff.
9. Resolve repository license intent and complete the release-specific GitHub audit.

## 24. Recommended next steps

The next phase should begin with security and external verification, not by wiring guessed data. Choose Auth/access policy; verify the target VPS and installed service versions with read-only inspection; document exact output schemas; then implement and test the VPS collector. Only after authenticated access and a reviewed data contract exist should private snapshot routes, data fetching, Realtime, and functional record filters be connected.

## 25. Instructions for the future backend integration agent

1. Read `AGENTS.md`, `DESIGN.md`, this file, the FastAPI source, and the Supabase migration before editing.
2. Treat current collector classes as interfaces. Do not infer available commands, APIs, paths, metrics, or records from Ruang or this UI.
3. Obtain the target VPS distribution and installed Hermes/9Router versions, then verify official read-only interfaces and least-privilege access on that host. Do not modify or restart services.
4. Implement only fixed allowlisted reads using structured responses where available, finite timeouts/output limits, schema validation, redaction, per-source error isolation, provenance, and freshness.
5. Keep collection disabled until reviewed configuration is supplied. Do not create generic shell, terminal, arbitrary file, command proxy, manual HTTP collection, or agent-control routes.
6. Before exposing snapshots, implement API authentication/authorization and decide the intended user/tenant read scope. Cloudflare Tunnel and the current Supabase SSR helper are not substitutes.
7. Never expose `service_role` or any VPS/Hermes/9Router/tunnel credential to Next.js/browser code. Preserve append-only snapshot behavior and verify RLS locally.
8. Add tests for verified schemas, stale/error retention, redaction, request limits, auth denial, and source isolation. Run frontend and backend quality gates and report exact commands/results.
9. Keep all dashboard operations read-only. Do not deploy, migrate a production project, commit, or push without explicit authorization.
