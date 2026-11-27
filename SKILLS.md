# SKILLS.md — References for DigiJockeys Office

This file contains references, not mandatory dependencies. Development can begin without installing third-party skills. Inspect each skill's `SKILL.md`, license, scripts, and install instructions before adopting it. Never execute an unreviewed installer or copy anything from a quarantine directory.

## Primary functional reference

### Ruang — Hermes 3D Virtual Office
Repository: https://github.com/yugienugraha/ruang

Use Ruang as the primary reference for:
- 3D and 2D virtual office experience
- Agent discovery, status, detail dialog, and office HUD
- Crew/stats/activity panel
- Read-only Kanban board and task details
- Cron calendar and schedules
- Sessions and activity history
- Agent memory and context files
- Read-only per-agent folder browsing
- Logs and source availability
- Token usage and cost breakdown
- Refresh, caching, freshness, and stale-data handling
- Access protection and profile privacy concepts

Important adaptation:
Ruang's README describes a local application that reads the Hermes CLI on the same machine. DigiJockeys Office is a remote VPS monitoring product. Do not copy Ruang's code, local filesystem assumptions, CLI execution model, endpoints, or deployment architecture without review. Implement a separately secured FastAPI collector on the VPS and expose only normalized, verified, read-only data to the Next.js application.

## Core technology references

### Next.js
https://nextjs.org/docs
Use App Router documentation matching the installed version.

### Tailwind CSS
https://tailwindcss.com/docs
Use documentation matching the installed major version.

### shadcn/ui
https://ui.shadcn.com/docs
Use accessible project-local UI primitives.

### Motion for React
https://motion.dev/docs/react
Use for purposeful interface transitions and micro-interactions. Remotion is a separate video-rendering tool and is not required for normal dashboard animation.

### Three.js
https://threejs.org/docs/

### React Three Fiber
https://r3f.docs.pmnd.rs/

### Drei
https://github.com/pmndrs/drei

Use these for the Virtual Office scene. Lazy-load the 3D experience and provide a 2D/accessible fallback.

### Supabase
https://supabase.com/docs
Use for authentication, database, realtime, and historical snapshots. Keep privileged keys server-side and enforce Row Level Security.

### FastAPI
https://fastapi.tiangolo.com/
Use for the VPS-side collector API. Expose narrowly scoped, authenticated read-only endpoints.

### Cloudflare Tunnel
https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/
Use as a private connectivity option. Tunnel connectivity does not replace application authentication and authorization.

### Accessibility
https://www.w3.org/TR/WCAG22/
Target WCAG 2.2 AA.

### Security
https://cheatsheetseries.owasp.org/
Use for authentication, authorization, secret handling, validation, API security, and logging.

## Skill selection guidance

When a reusable skill is useful, prioritize:
1. Frontend design / UI design
2. UI layout and visual hierarchy
3. Typography and color systems
4. Design tokens
5. Next.js / React / Tailwind
6. Motion and animation
7. Three.js / React Three Fiber
8. Accessibility and web quality
9. Security review

Avoid installing overlapping skills that repeat the same workflow. Skills are optional aids; `AGENTS.md` and `DESIGN.md` remain authoritative.
