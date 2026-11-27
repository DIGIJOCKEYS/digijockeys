# DigiJockeys Office

**AI Operations Center** — a read-only dashboard foundation for observing verified agent, service, task, schedule, activity, infrastructure, and usage data.

The project combines a Next.js dashboard, a separate FastAPI monitoring API, and a Supabase schema/authentication foundation. Monitoring integrations are not connected. The interface reports unavailable or unknown data rather than inventing operational values.

## Overview

DigiJockeys Office is designed for remote, read-only monitoring of Hermes Agent, 9Router, VPS infrastructure, and the data collector. The browser is not permitted to access VPS files, shells, Hermes CLI, or privileged service interfaces. A future collector on the VPS will expose narrowly scoped, normalized data through an authenticated API boundary.

## Features

- Responsive Sage Green dashboard shell with Overview, Virtual Office, Agents, Tasks, Schedules, Activity, Memory & Files, Logs, Usage & Costs, and Settings routes.
- Light, Dark, and System theme selection, including a functional theme preference on Settings.
- Overview with separate source availability, service-health semantics, unavailable metrics, freshness, agent summary, activity, schedule, and infrastructure states.
- Two-floor Virtual Office with a lazy-loaded 3D scene, keyboard-accessible 2D plan, floor and room selection, camera controls, and WebGL/reduced-motion fallback behavior.
- Route-specific read-only empty states. Agent and gateway states remain separate; absent values are not treated as zero.
- Server-only, bounded GET client for the existing public FastAPI health and metadata contracts. It is not called by the dashboard yet and adds no private monitoring endpoint.
- FastAPI collector registry, typed normalization, freshness evaluation, bounded orchestration, optional scheduler disabled by default, and an append-only Supabase repository foundation.
- Supabase SSR client/session helpers and a reviewed append-only snapshot migration with RLS. These are not a configured authentication or monitoring integration.

## Screenshots

Screenshots are not included yet. Add reviewed desktop and mobile captures here when they are available.

- `[Screenshot placeholder — Overview, desktop]`
- `[Screenshot placeholder — Virtual Office, 2D and 3D]`
- `[Screenshot placeholder — mobile navigation and dashboard]`

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS 4, CSS Modules, Geist |
| UI and motion | Lucide React, Motion for React |
| Virtual Office | Three.js, React Three Fiber, Drei, SVG 2D plan |
| Charts | Recharts is installed; charts are intentionally not rendered without verified usage data |
| Backend | FastAPI, Pydantic, Supabase Python client, pytest, Ruff |
| Database foundation | Supabase PostgreSQL, append-only snapshots, RLS and pgTAP checks |
| Deployment target | Vercel frontend; backend deployment is separate and not configured |

## Architecture

```text
Browser
  └─ Next.js App Router (Vercel target)
       ├─ Read-only dashboard UI and local appearance preference
       ├─ Optional Supabase SSR session helpers (no login or route guard)
       └─ Server-only client for the existing public API routes (not wired to pages)

FastAPI (separate service)
  ├─ GET /api/v1/health
  ├─ GET /api/v1/metadata
  └─ Internal, disabled-by-default collector foundation

Supabase (local schema/auth foundation only)
  └─ Append-only monitoring_snapshots table and RLS migration (not applied remotely)
```

The current health endpoint reports the FastAPI process only. It does not report VPS, Hermes, 9Router, Supabase, or collector health. All three source collectors remain unconfigured. No private monitoring route, tunnel, VPS adapter, realtime subscription, or production data query exists.

## Project structure

```text
src/app/                       App Router layouts, routes, metadata and error states
src/components/dashboard/      Overview and route-specific read-only views
src/components/layout/         Responsive application shell and navigation
src/components/theme/          Light/Dark/System theme state and control
src/components/virtual-office/ Two-floor 2D/3D Virtual Office
src/components/ui/             Shared empty states, badges, panels and headings
src/config/                     Navigation and truthful disconnected dashboard states
src/lib/api/                    Server-only client/types for current health and metadata routes
src/lib/supabase/               Optional SSR clients and session helpers
src/types/                      Dashboard, monitoring and Virtual Office types
backend/app/api/                Current FastAPI health and metadata routes
backend/app/collectors/         Disabled source interfaces and Phase 4.3 architecture
backend/app/db/                 Optional Supabase client and bounded snapshot repository
backend/app/schemas/            Pydantic API, source, freshness and telemetry contracts
backend/tests/                  Offline backend contract, collector, database and scheduler tests
supabase/migrations/            Append-only monitoring snapshot schema and access policy
supabase/tests/                 pgTAP RLS and append-only checks
```

## Local installation

Requirements: Node.js/npm compatible with the versions in `package-lock.json`; Python 3.11+ for the backend. Docker and the Supabase CLI are needed only for local Supabase database tests.

```sh
npm ci
cp .env.example .env
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` in place of `cp`. The Supabase browser-safe variables may be left empty; the dashboard still renders without Supabase. Leave `DJ_MONITORING_API_BASE_URL` empty unless the server-side health/metadata client is intentionally configured.

The frontend is available at `http://localhost:3000` during local development.

### Backend development

From the repository root:

```sh
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
cd backend
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --no-access-log
```

On Windows, create the environment with `py -3 -m venv backend/.venv`, activate commands through `backend/.venv/Scripts/python.exe`, then start Uvicorn from `backend/`. The API documentation is served at `/docs`; the existing endpoints are `/api/v1/health` and `/api/v1/metadata`.

## Environment variables

Example files contain names and safe placeholders only. Do not commit `.env` files or put privileged values in `NEXT_PUBLIC_*`.

| Variable | Runtime | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Next.js browser/server | Supabase project URL for optional SSR auth helpers |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Next.js browser/server | Public publishable key; database access still depends on RLS |
| `DJ_MONITORING_API_BASE_URL` | Next.js server only | Optional base URL for existing public health/metadata routes; no page currently calls it |
| `DJ_*` settings in `backend/.env.example` | FastAPI server only | Runtime, CORS, bounded collector/scheduler, and optional Supabase settings |
| `DJ_SUPABASE_SERVICE_ROLE_KEY` | FastAPI server only | Privileged database key; never expose to Next.js, browser code, or `NEXT_PUBLIC_*` |

Keep all VPS, tunnel, collector, Hermes, 9Router, and database credentials in an approved server-side secret store. Do not set any of them in Vercel frontend environment variables.

## Development and quality commands

```sh
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run test:security
```

Run `npm run test:security` after a production build so it can inspect generated browser assets. The offline backend checks run from `backend/`:

```sh
.venv/bin/python -m pytest tests -q
.venv/bin/python -m ruff check app tests
.venv/bin/python -m ruff format --check app tests
.venv/bin/python -m pip check
```

On Windows, substitute `.venv\Scripts\python.exe` for `.venv/bin/python`.

## Vercel deployment

No production URL or Vercel project is configured, and this project has not been deployed.

1. Import the repository and keep the project root as the Vercel Root Directory.
2. Use the detected Next.js framework defaults. The production build command is `npm run build`; the lockfile is `package-lock.json`.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` only if the optional Supabase session helpers are intentionally configured. They are not required for the disconnected UI.
4. Leave `DJ_MONITORING_API_BASE_URL` unset until the public health/metadata client is intentionally enabled. It is server-only and must be an HTTPS URL outside local development.
5. Do not add service-role, VPS, tunnel, Hermes, 9Router, database-password, or collector credentials to the frontend project.
6. Run typecheck, lint, tests, production build, and client secret scan against the exact release revision before deployment.

Robots metadata currently disallows indexing because this is an operations dashboard. Robots rules are not access control. The dashboard has no login or route guard yet; do not connect or display confidential monitoring data until authentication and authorization are implemented and reviewed.

## Security notes

- The browser never invokes Hermes, a shell, local files, or privileged VPS interfaces.
- Monitoring operations are observational only; the API currently exposes process health and public capability metadata.
- The FastAPI `service_role` key is privileged and must stay on the backend. The snapshot repository uses fixed append/read operations; never expose it through an unauthenticated route.
- Supabase RLS currently allows any authenticated user to read all monitoring snapshots. Trusted account provisioning and the intended user-access model must be chosen before private snapshots are inserted.
- Supabase session helpers do not provide login or protect dashboard routes. Authentication, API caller authorization, audit storage, and production ingress remain future work.
- `robots.txt` and `noindex` do not protect a route.
- Source output, file content, and logs must be validated and redacted by the VPS collector before they leave the host.

## Current limitations

- Hermes, 9Router, VPS, and Supabase projects are not connected. All source collectors are interface-only and unconfigured.
- Phase 4.3 provides internal orchestration and an optional scheduler, but no source collection runs by default and no collection route is public.
- Agents, tasks, schedules, activity, files, logs, and usage pages show honest empty/unavailable states. Real task search/filters, schedules, history, file browsing, log filters, and analytics require verified source DTOs and authenticated read paths.
- The task page's requested workflow stages are presentation targets, not claims about an installed Hermes workflow.
- There is no sign-in UI, dashboard route protection, FastAPI JWT validation, tenant/role model, or production access-control configuration.
- Supabase has not been linked to a project; migrations and pgTAP checks have not run against a database. Realtime is disabled.
- Vercel deployment, domain, production URLs, and secrets are not configured.
- `package.json` declares ISC, but there is no repository `LICENSE` file. Confirm and add the intended legal license before public release.

## Roadmap

1. Select a Supabase authentication provider and trusted account provisioning policy; implement and verify route protection.
2. Verify the actual target VPS, Hermes, and 9Router versions and their fixed read-only interfaces.
3. Implement narrowly scoped adapters and source DTOs only after external verification; keep them disabled until configured.
4. Authenticate and authorize access to private monitoring data before adding any private API route or history query.
5. Apply and verify the Supabase migration in a local database, then explicitly review a target project before remote migration.
6. Connect data freshness, stale-data retention, history, Realtime (if needed), and verified route controls to the UI.
7. Configure production secrets/ingress and Vercel only after access control and deployment review.
