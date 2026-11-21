---
name: verify-release
description: >-
  Run pre-release, post-build, and deployment verification checks across the
  monorepo's apps, Storybook, GitHub Pages artifact staging, and Vercel
  services routing against docs/testing-strategy.md and docs/architecture.md.
  Use when preparing a release, reproducing a Pages build, auditing vercel.json
  or base-path routing, or executing workspace README release checklists; not
  for routine feature coding (use create-feature or enhance-feature),
  dependency advisories (use triage-dependabot), or security-policy hardening
  (use audit-security).
---

# Verify Release

Validate built production artifacts, deployment base paths, routing configuration, and workspace release checklists before or after deployment. Clearly separate **verified automated/local checks** from **unverified live-host, browser, or external-provider checks**.

## 1. Establish verification scope and target

1. Read `AGENTS.md`, `docs/testing-strategy.md` (especially `Choosing checks` and `Release checks`), and `docs/architecture.md` (especially `Build configuration` and `Routing and deployment`).
2. Inspect the deployment configs and owning workspace READMEs:
   - Root `package.json`, `turbo.json`, `vercel.json`, `.github/workflows/ci.yml`, and `.github/workflows/deploy.yml`.
   - Every affected workspace's `apps/<app>/README.md` (and `packages/ui/README.md` if shared UI changed) for app-specific release checklists, base paths, hidden/inactive sections, environment variables, and external service prerequisites.
3. Determine the verification target:
   - **Pre-merge / local production verification:** CI suite, production builds, Pages artifact staging reproduction, routing/config invariants, and local built-app preview/start checks (when runnable).
   - **Post-deploy / hosted release verification:** Confirm the deployed commit SHA/workflow outcome, verify configured public URLs, and walk through each app's live release checklist (marking any uninspected live-host checks honestly as unverified).
4. Keep this skill **read-only by default** unless the user explicitly asks to fix a discovered release defect (in which case scope the fix narrowly or hand off to the appropriate skill).

## 2. Load the release checklist

Load [Release verification checklist](./references/release-verification-checklist.md) for exact CI commands, GitHub Pages build reproduction steps, `vercel.json` routing invariants, and browser/manual verification items.

## 3. Verify automated CI parity

Run the full repository validation sequence from the repository root (matching `.github/workflows/ci.yml`):

1. `npm run lint`
2. `npm run format:check`
3. `npm run test`
4. `npm run typecheck`
5. `npm run build`

Use `npm.cmd` and `npx.cmd` on Windows PowerShell if `.ps1` launchers are blocked. Verify that builds and tests succeed without live secrets or cloud credentials.

## 4. Verify deployment configuration and base-path invariants

Inspect configuration files directly against `docs/architecture.md`:

1. **Turbo & environment inputs (`turbo.json`):**
   - Confirm build-affecting variables (`STORYBOOK_BASE_PATH`, `VERCEL`, and any workspace build inputs) are listed in `tasks.build.env`.
   - Confirm no runtime secrets appear in client build env vars (`VITE_*`, `NEXT_PUBLIC_*`) or CI/Pages build steps.
2. **GitHub Pages staging (`.github/workflows/deploy.yml`):**
   - Verify the configured `STORYBOOK_BASE_PATH`, static app outputs (`dist/`), site-level `404.html` SPA fallback copy, and any static handoff page generation for server-backed apps.
   - When base paths, Storybook config, handoff scripts, or deployment workflows changed, reproduce the Pages build locally with the configured `STORYBOOK_BASE_PATH`, verify emitted asset paths/references, and **clear `STORYBOOK_BASE_PATH` afterward** so subsequent local Storybook builds keep their default base.
3. **Vercel services routing (`vercel.json` and any standalone `apps/*/vercel.json`):**
   - Confirm more specific subpath prefixes appear **before** broader catch-all prefixes.
   - Confirm explicit trailing-slash roots appear before `:path(.*)` descendant rules.
   - Confirm static Vite services strip their subpath prefix before `{ "handle": "filesystem" }` and fall back to `/index.html` when using client-side routing.
   - Confirm Storybook serves static files without an SPA fallback.
   - Confirm Next.js services forward the full path matching `basePath` with **no** SPA catch-all rewrite.
   - Confirm cross-app links use standard browser anchors (`<a>` or `@portfolio/ui` `Link`) rather than cross-app SPA router paths.

## 5. Run built-app and workspace README release checks

Execute every runnable check and explicitly record what requires manual or live-host confirmation:

1. **Built Vite apps:** Serve with `npm run preview --workspace=<vite-workspace>` (after building). Check direct base URL load and reload, browser console/network for missing assets or base-path errors, unknown-route `404` fallback, responsive narrow/wide layouts, theme toggling/persistence (where supported), all configured locales (in localized apps), documented inactive/hidden sections, and modal keyboard navigation (Escape, Tab wrap, focus restoration).
2. **Built Storybook:** Open the manager and individual stories (both light and dark themes via Theme toolbar, including portaled components) and confirm iframe assets load under the configured base path.
3. **Built Next.js / server-backed apps:** Serve with `npm run start --workspace=<next-workspace>` (only when local/dev services are configured) or inspect built routes/handoff output. Track live backend flows, authentication/cross-session denial, signed storage transfers, scheduled jobs/webhooks, and live HTTP response headers (`CSP`, `HSTS`, `frame-ancestors`, `Cache-Control: no-store`) as verified only when observed against a running host.
4. **Combined Vercel routing (optional):** Note `vercel dev --local` (when Vercel CLI is installed) to verify combined multi-service rewrites locally.
5. **Clean up temporary artifacts/processes:** Stop any started local preview/dev servers, remove any temporary local staging output outside ignored build directories, and confirm `git status` is clean of stray build artifacts.

## 6. Respect approval gates

- Do **not** trigger deployments, push tags/commits, modify GitHub Actions variables/environments, rotate secrets, install dependencies, or mutate live cloud databases/storage/webhooks without explicit user approval.
- Never claim a browser check, live URL, webhook sync, or response header passed unless directly observed.

## 7. Deliver structured release report

Report concisely in this order:

1. Target scope (commit/branch, affected workspaces, deployment targets: GitHub Pages and/or Vercel).
2. Automated CI check results (exact commands run and observed pass/fail status).
3. Deployment config, base-path, and Pages/Vercel routing verification results (including Pages build reproduction if run).
4. Workspace release checklist results: **Verified** vs. **Blocked / Unverified (manual or live-host steps required)**.
5. Go/no-go summary, release blockers (if any), and rollback/follow-up notes.

## Skill boundaries

- Use **this skill** (`verify-release`) for pre-release validation, CI parity, GitHub Pages build reproduction, `vercel.json` routing checks, and workspace release checklists.
- Use `audit-security` for deep trust-boundary, auth/session, storage, header, or CI workflow security audits/remediation.
- Use `audit-performance` for production bundle/runtime profiling and Core Web Vitals optimization.
- Use `audit-accessibility` for thorough WCAG 2.2, keyboard, ARIA, and assistive-technology audits.
- Use `triage-dependabot` for npm audit findings and Dependabot alerts.
- Use `commit-push-staged` to commit and push already-staged changes after release checks pass.
- Use `sync-docs` if release steps, base paths, or deployment docs drifted from configuration.
