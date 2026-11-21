# Monorepo Wiring, Deployment & Validation

Use this reference to integrate a new workspace under `apps/<name>` into the monorepo safely and select the right verification checks.

## 1. Workspace discovery and lockfile hygiene

- Root `package.json` already declares `"workspaces": ["apps/*", "packages/*"]`, so npm and Turborepo discover `apps/<name>` automatically once its `package.json` exists.
- **Single root lockfile**: Never create a `package-lock.json` inside `apps/<name>/`.
- **Workspace linking (`npm install`)**: Because `npm ci` validates against the committed root `package-lock.json`, adding a new workspace or changing workspace dependencies requires running `npm install` from the repository root to link the workspace and update `package-lock.json`. **Treat `npm install` as an approval gate** — ask for explicit user approval before running it.

## 2. Port allocation

Keep local dev and preview ports unique so root `npm run dev` can launch every workspace simultaneously without port collisions:

| Workspace               | Stack       | Dev port                                                                | Preview port   |
| ----------------------- | ----------- | ----------------------------------------------------------------------- | -------------- |
| `@portfolio/site`       | Vite        | `5173`                                                                  | `4173`         |
| `@portfolio/sanitiser`  | Next.js     | `3000`                                                                  | —              |
| `@portfolio/storybook`  | Storybook   | `6006`                                                                  | —              |
| New app (`apps/<name>`) | Vite / Next | Pick next unused port (e.g. `5174`/`4174` for Vite, `3001` for Next.js) | Unique if Vite |

Check all existing `apps/*/package.json` and `apps/*/vite.config.*` files before assigning a port in case additional apps were added after this table was written.

## 3. Root `package.json`, `.oxlintrc.json`, and `turbo.json`

### Root `package.json` scripts

Add targeted convenience scripts matching existing naming:

```json
"dev:<name>": "turbo run dev --filter=@portfolio/<name>",
"build:<name>": "turbo run build --filter=@portfolio/<name>"
```

Optionally add `"test:<name>"` or `"preview:<name>"` when helpful.

### `.oxlintrc.json`

- Existing boundary rules already match `apps/*/src/{features,lib,server}/**/*`, `apps/*/src/shared/**/*`, and `{apps,packages}/**/*.{jsx,tsx}` automatically.
- **Next.js apps only**: Add `apps/<name>/src/app/**/*.{ts,tsx}` to the `react/only-export-components` override (allowing `metadata`, `generateMetadata`, `viewport`, `generateViewport`, `dynamic`, `revalidate`, `runtime`, `maxDuration`).

### `turbo.json`

- `build` already caches `dist/**`, `out/**`, and `.next/**`, and `dev`, `preview`, `test`, and `typecheck` tasks are already configured.
- Edit `turbo.json` only if the new app introduces build-affecting environment variables that must be forwarded in Turbo strict mode (`tasks.build.env`) or uses a non-standard output directory.

## 4. Deployment wiring (approval-gated)

Do not modify deployment files unless explicitly requested and approved by the user.

### Vercel services (`vercel.json`)

1. Register a service entry under `services.<name>`:
   - `root`: `"apps/<name>"`
   - `framework`: `"vite"` or `"nextjs"`
   - `installCommand`: `"cd ../.. && npm ci"`
   - `buildCommand`: `"npm run build"`
   - `outputDirectory`: `"dist"` (Vite) or `".next"` (Next.js)
   - For static **Vite** services under a subpath prefix (such as `/portfolio/<name>/`), include service-scoped `routes` that strip the prefix before `{ "handle": "filesystem" }` and fall back to `/index.html` (if using client-side routing).
2. Add `rewrites` for the new app's explicit trailing-slash root (`/portfolio/<name>/`) and descendant paths (`/portfolio/<name>/:path(.*)`) **before** the catch-all `/portfolio/` and `/portfolio/:path(.*)` portfolio rewrites.

### GitHub Pages (`.github/workflows/deploy.yml`)

- **Static Vite app**: Create `dist/<name>` in the staging step and copy `apps/<name>/dist/.` into `dist/<name>/` (building with the matching public `base` path).
- **Node.js / Next.js app**: GitHub Pages cannot host a Node server; stage a static handoff page (following the `apps/sanitiser/scripts/create-pages-handoff.mjs` pattern) with an optional `<APP>_PUBLIC_URL` repository Actions variable for HTTPS redirection.

## 5. Documentation follow-up

Adding or extracting an app affects repository-wide documentation (`README.md`, `AGENTS.md`, `docs/architecture.md`, `docs/feature-structure.md`, `docs/testing-strategy.md`). Either update affected docs only if requested in scope, or recommend running `sync-architecture-docs` as the immediate follow-up step.

## 6. Verification command matrix

Run from the repository root. On Windows PowerShell, use `npm.cmd` and `npx.cmd` if `.ps1` script execution is blocked.

### Format changed files first

```sh
npx --no-install prettier --write <changed-files>
npx --no-install prettier --check <changed-files>
```

### Targeted workspace checks (during iteration)

```sh
npm run lint
npm run test --workspace=@portfolio/<name>
npm run typecheck --workspace=@portfolio/<name>
npm run build --workspace=@portfolio/<name>
```

In Mode B (**Extract & Move**), also run targeted `test`, `typecheck`, and `build` for the modified source workspace.

### Full repository checks (required before handoff)

Because creating an app modifies root manifests, workspace linking, or shared lint/deployment configs, run the full CI suite once workspace linking is complete:

```sh
npm run lint
npm run format:check
npm run test
npm run typecheck
npm run build
```

When GitHub Pages staging or base paths changed, also reproduce the Pages build (`STORYBOOK_BASE_PATH=/portfolio/storybook/` + `npm run build`, then unset `STORYBOOK_BASE_PATH`) and verify local dev/preview routes in a browser when feasible.
