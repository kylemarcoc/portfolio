# Release Verification Checklist & Commands

Use this reference alongside `docs/testing-strategy.md` and `docs/architecture.md` when validating a release candidate or deployment in this monorepo.

## 1. Full CI parity check

Run from the repository root (use `npm.cmd` and `npx.cmd` on Windows PowerShell if `.ps1` launchers are blocked):

```sh
npm run lint
npm run format:check
npm run test
npm run typecheck
npm run build
```

Verify that all five checks pass without live cloud credentials or private `.env.local` secrets.

## 2. Reproduce the GitHub Pages build locally

Check `.github/workflows/deploy.yml` for the current `STORYBOOK_BASE_PATH` and staging commands.

In PowerShell from the repository root:

```powershell
$env:STORYBOOK_BASE_PATH = '<configured-pages-storybook-base>'
npm run build
Remove-Item Env:STORYBOOK_BASE_PATH
```

Verify:

- `STORYBOOK_BASE_PATH` and `VERCEL` are declared in `turbo.json` under `tasks.build.env`.
- Static app outputs exist in their workspace `dist/` directories with expected subpath asset references.
- Any static handoff generator script declared in `.github/workflows/deploy.yml` runs cleanly and produces a valid fallback/redirect page (without leaking secrets or allowing unsafe redirect schemes).
- Site-level `404.html` fallback strategy matches `docs/architecture.md#github-pages-staging`.
- `STORYBOOK_BASE_PATH` is cleared after verification so future local Storybook builds default to `/`.

## 3. Vercel services routing audit (`vercel.json`)

Verify these invariants from `docs/architecture.md#vercel-services`:

- [ ] More specific subpath prefixes appear **before** broader catch-all prefixes in `rewrites`.
- [ ] Explicit trailing-slash roots appear before `:path(.*)` descendant rules.
- [ ] Static Vite services strip their subpath prefix before `{ "handle": "filesystem" }` and fall back to `/index.html` for SPA routes.
- [ ] Storybook serves static files with **no** SPA catch-all fallback, and uses its configured Vercel subpath when `VERCEL=1` (overridable via `STORYBOOK_BASE_PATH`).
- [ ] Next.js services forward the full path matching `next.config.*` `basePath` with **no** SPA catch-all rewrite.
- [ ] Standalone workspace `vercel.json` files (when present) install from the root lockfile (`npm ci`) and build via the owning workspace without conflicting with root services.
- [ ] Optional local multi-service check when Vercel CLI is installed: `vercel dev --local`.

## 4. Built-app verification checklist (browser / live host)

Execute against built production servers (`npm run preview --workspace=<vite-workspace>`, `npm run start --workspace=<next-workspace>`, or the deployed URL) and follow each owning `apps/<app>/README.md`:

- [ ] **Base path & reload:** Open each app's public base URL and deep routes directly, then hard-reload. Confirm zero console errors, zero 404/base-path asset failures, and working `404.html` fallback on unknown URLs.
- [ ] **Storybook:** Open Storybook manager and at least one component story (including a portaled control); toggle light/dark themes in the Theme toolbar and confirm iframe assets load cleanly.
- [ ] **Themes & responsiveness:** Check narrow and wide viewports; toggle light/dark themes where supported and confirm persistence across reload.
- [ ] **Localization:** In localized apps, switch across every configured locale and check visible copy, labels, errors, and document/nav text.
- [ ] **Hidden/inactive sections:** Confirm any sections or links documented as intentionally hidden in `apps/<app>/README.md` remain hidden.
- [ ] **Interactive & keyboard smoke checks:** Test primary forms/actions, validation/error states, and modal keyboard navigation (Escape dismissal, Tab/Shift+Tab wrap, focus restoration).
- [ ] **Server-backed apps (live/staging host):** Verify live end-to-end operations, cross-session authorization denial (`401`/`403`/`404`), signed storage uploads/downloads bypassing serverless body limits, background job registration/webhook sync, cleanup behavior, and actual HTTP response headers (`Cache-Control: no-store`, CSP, HSTS, framing).

## 5. Honest verification status table

Always classify each item in the final release report:

| Status     | Meaning                                                                                |
| ---------- | -------------------------------------------------------------------------------------- |
| Verified   | Command, config check, or browser/live check was executed and directly observed.       |
| Failed     | Executed and observed a failure (include exact error/path and whether pre-existing).   |
| Unverified | Could not run in this environment (e.g., no live host, browser, or cloud credentials). |
