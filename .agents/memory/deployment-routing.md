# Deployment and multi-app subpath routing

## Vercel Services subpath prefix-stripping and dual-host base paths

- **Date:** 2026-11-18 (commits `368260a`, `e0237ba`)
- **Scope:** Root `vercel.json`, `.github/workflows/deploy.yml`, `turbo.json`, and workspace base-path configuration (`apps/portfolio/vite.config.ts`, `apps/tic-tac-toe/vite.config.js`, `apps/storybook/.storybook/main.ts`)
- **Evidence:** Commits `368260a` and `e0237ba` fixed broken asset and route lookups on Vercel Services because top-level `rewrites` dispatch to services while each service's `routes` table still evaluates the incoming public `/portfolio/...` pathname; verified against live `vercel.json`, `.github/workflows/deploy.yml`, and `apps/storybook/.storybook/main.ts`.
- **Action:** When adding or renaming a workspace app or subpath under `/portfolio/`, order more specific top-level `rewrites` before `/portfolio/:path(.*)` in `vercel.json`, include service-scoped prefix-stripping `routes` (`continue: true`) before `{"handle": "filesystem"}` on every service (including static builds like Storybook), keep Vite `base` and `STORYBOOK_BASE_PATH` / `VERCEL === '1'` fallbacks aligned, and mirror the subpath directory staging in `.github/workflows/deploy.yml`.
- **Reassess when:** `vercel.json` stops using multi-service subpath rewrites, `.github/workflows/deploy.yml` changes its Pages artifact layout, or workspaces deploy to separate origins.
