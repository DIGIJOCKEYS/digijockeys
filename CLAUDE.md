# CLAUDE.md — DigiJockeys Office

Claude Code-specific workflow notes. Project-wide requirements are in `AGENTS.md`; visual rules are in `DESIGN.md`; optional references are in `SKILLS.md`.

## Workflow
- For broad, uncertain, or architectural work, inspect first and propose a concise plan before editing.
- For clearly scoped tasks, make the smallest safe change.
- Read the relevant project instructions before implementation.
- Do not assume the application has been initialized; inspect the actual repository.
- Use npm and run scripts with `npm run <script>`.
- Run focused checks while iterating, then the available full quality gate before finishing.
- Never claim tests, lint, typecheck, build, or integrations passed unless actually run.

## Code conventions
- Prefer existing local patterns and helper APIs before introducing abstractions.
- Keep generated, packaged, and runtime asset boundaries intact.
- Do not move files across host/webview ownership boundaries without updating build and packaging configuration.
- Never place comments on the first two lines of a source file.
- Prefer concise section markers such as `// ── Constants ──`.
- Use JSDoc only for API intent, constraints, and edge cases.

## Safety
- Follow the read-only product boundary and security requirements in `AGENTS.md`.
- Never expose secrets in client bundles, logs, screenshots, or committed files.
- Do not run destructive operations, overwrite configuration, or change VPS services without explicit approval.
- If an integration's documented read-only behavior cannot be verified, stop and report the uncertainty.
