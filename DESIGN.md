# DESIGN.md — DigiJockeys Office Design System

## Product character

**DigiJockeys Office — AI Operations Center**

The product combines the functional experience of Ruang's virtual office and read-only mission control with DigiJockeys Office's own Sage Green visual identity.

Functional reference: https://github.com/yugienugraha/ruang  
Visual direction: Sage / Organic Quiet UI, Geist typography, frosted-acrylic glassmorphism.

This is a real operations dashboard. Readability, status accuracy, information hierarchy, and accessibility take priority over decoration.

## Brand colors

| Token | Value | Intended use |
|---|---|---|
| Primary | `#6b8f71` | Primary action and brand accent |
| Primary strong | `#3f5f45` | Strong emphasis and selected state |
| Primary soft | `#dde5c7` | Soft selected surface |
| Surface | `#fbfbea` | Main light surface |
| Surface muted | `#f1f5dc` | Secondary light surface |
| Text | `#283d2f` | Main light-theme text |
| Border | `#58795d` | Borders and separators |
| Success | `#16A34A` | Success state |
| Warning | `#D97706` | Warning state |
| Danger | `#DC2626` | Error/destructive state |

Use semantic CSS variables and theme tokens. Do not scatter raw hex values through components. Build a coherent dark theme with the same Sage identity; do not simply invert light colors. Validate contrast in both themes.

## Typography

- Primary/display: `Geist, system-ui, sans-serif`.
- Monospace: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`.
- Weights: 400, 500, 600, 700.
- Default UI weight: 600.
- Keep labels concise and headings semantic. Reserve uppercase for short metadata.

## Spacing and radius

Spacing scale: 4, 8, 12, 16, 24, 32, 48px.

- 4px radius: compact controls.
- 8px radius: standard cards and inputs.
- 12px radius: large feature surfaces.

Use spacing and alignment before adding borders. Keep dense tables and logs compact but comfortable.

## Glassmorphism

Use restrained frosted acrylic:
- Translucent tinted fill.
- Backdrop blur only where it adds depth.
- Thin visible border and soft shadow.
- Optional subtle inner highlight.
- Stronger opacity for dialogs, menus, forms, and dense decision surfaces.
- Solid fallback when backdrop-filter is unavailable.

Do not make every card translucent. Do not nest glass cards. Never sacrifice text contrast for blur or glow. Use solid/near-solid surfaces for tables, logs, code, file content, and long-form information.

## Layout and navigation

- Responsive desktop-first operations shell with collapsible sidebar.
- Practical mobile navigation.
- Clear page title, concise context, source freshness, and refresh affordance.
- Overview prioritizes high-value operational signals and recent activity.
- Virtual Office is a dedicated immersive page; do not make all other pages depend on WebGL.
- Keep tables, kanban columns, filters, and logs readable and stable.

## Virtual Office visual direction

Use Ruang as a functional and spatial reference, but create DigiJockeys Office's own Sage Green environment.

- Isometric 3D miniature office with a clear floor plan and readable zones.
- Individual workstation per discovered agent.
- Optional meeting room, lounge, and shared workspace where useful.
- Use simple, cohesive geometry and restrained materials; avoid excessive futuristic neon.
- Sage/wood/neutral materials with green accents and clear lighting.
- Agents have readable visual states and labels; state must come from verified telemetry.
- Idle wandering or ambient character animation is decorative only and must never imply actual work.
- Click/select an agent to open a readable detail panel.
- Provide rotate, zoom, pan, and reset controls with keyboard alternatives where practical.
- Provide a 2D fallback for no WebGL, reduced motion, and low-powered devices.
- Theme-aware lighting: calm daylight in Light theme and restrained evening lighting in Dark theme.
- Keep scene performance in mind: lazy-load 3D, limit draw calls, and avoid unnecessary high-poly assets.

## Motion

- Motion explains state change or spatial context; it is not decoration.
- Standard durations: 120ms fast, 180ms normal, 260ms slow.
- Use Motion for React (`motion/react`) for UI transitions and micro-interactions.
- Use Three.js/R3F animation for the office scene only when it supports the experience.
- Respect `prefers-reduced-motion`.
- Do not make hover the only way to reveal information.

## Themes

Support Light, Dark, and System. Keep semantic surface, text, border, accent, and status tokens coherent across themes. Ensure charts, 3D labels, tooltips, logs, and status badges remain legible.

## Components and accessibility

- Use shadcn/ui where suitable and customize to this system.
- Use Lucide React icons consistently.
- Pair status colors with text/icons; never rely on color alone.
- Interactive controls need visible focus, keyboard operation, and applicable disabled/loading/error states.
- Target WCAG 2.2 AA.
- Aim for 44×44px touch targets where practical.
- Use semantic HTML before ARIA and support reduced motion.

## Review checklist

- Information is immediately understandable.
- The dashboard is readable at desktop, tablet, and mobile widths.
- Glass effects are selective, have visible edges, and preserve contrast.
- Virtual Office has a usable 2D fallback.
- Agent animations do not misrepresent actual agent state.
- Both themes are coherent.
- Keyboard, focus, and reduced-motion behavior work.
