---
name: create-app
description: >-
  Create a new application workspace under apps/ in this monorepo (Vite + React
  or Next.js App Router), either from scratch or based on an existing app
  feature (extracting/moving or cloning/evolving it into a standalone app). Use
  when asked to scaffold a new app, spin out or promote a feature into its own
  workspace, or wire a new app into npm workspaces, Turborepo, @portfolio/ui,
  Oxlint, and deployment configs; not for adding a feature inside an existing
  app (use create-feature), architecture-only refactoring, or docs-only sync.
---

# Create App

Create a **clean, contract-driven application workspace** under `apps/<kebab-case-name>` that conforms to the monorepo's target architecture in `docs/` without copying legacy baggage from sibling apps. Start from a bare framework skeleton and add only the opt-in capabilities the new app (or migrated feature) requires.

## 1. Establish mode, stack, and scope

1. Read `AGENTS.md`, root `package.json`, `turbo.json`, and `.oxlintrc.json` before proposing files.
2. Identify the creation mode:
   - **Mode A — Greenfield app**: Create a new standalone workspace under `apps/<kebab-case-name>`.
   - **Mode B — Feature-based app**: Create `apps/<kebab-case-name>` from an existing feature inside another app (for example, `apps/<source>/src/features/<feature>/`). Always clarify whether to:
     - **Extract & Move**: Migrate the feature, tests, feature-only dependencies, locales, and env templates out of the source app, and agree on the source route's disposition (remove route, replace with a cross-app link, or keep a handoff/redirect).
     - **Clone & Evolve**: Copy the feature into the new clean workspace as a baseline while leaving the source app untouched.
3. Clarify underspecified requirements before creating files:
   - Folder name (`apps/<kebab-case-name>`) and workspace package name (`@portfolio/<name>`).
   - Target runtime chosen by technical need (not sibling resemblance): **Vite + React** (client-only / static SPA) vs **Next.js App Router** (Node.js APIs, Server Actions, SSR, or background jobs).
   - Public base path (for example, `'/'` or a configured subpath prefix matching `vercel.json` / `.github/workflows/deploy.yml`) and an unused local dev/preview port.
   - Opt-in capabilities: multi-route navigation, light/dark `ThemeProvider` vs static `data-ui-theme="light"`, English-only (default) vs `i18next` localization, and data/state/API needs.
   - Deployment scope: local workspace wiring only (default) vs also updating `vercel.json` and/or `.github/workflows/deploy.yml`.

## 2. Load reference checklists and relevant guides

Load only the references needed for the target stack and mode:

| Concern                         | Reference                                                                        |
| ------------------------------- | -------------------------------------------------------------------------------- |
| Vite + React minimal scaffold   | [Vite app scaffold](./references/vite-app-scaffold.md)                           |
| Next.js minimal scaffold        | [Next.js app scaffold](./references/nextjs-app-scaffold.md)                      |
| Feature-to-app extraction/clone | [Feature-to-app migration](./references/feature-to-app-migration.md)             |
| Monorepo wiring & validation    | [Monorepo wiring and validation](./references/monorepo-wiring-and-validation.md) |

Consult `docs/` selectively by topic:

- Workspace boundaries, layering, routing, and deployment: `docs/architecture.md`, `docs/feature-structure.md`
- TypeScript, naming, imports, and Prettier/Oxlint: `docs/coding-standards.md`
- State ownership defaults: `docs/state-management.md`
- HTTP adapters, Server Actions, validation, and errors: `docs/api-design.md`
- Shared UI, styling, and accessibility: `docs/component-guidelines.md`
- Trust boundaries, secrets, and storage rules: `docs/security.md`
- Test organization and validation matrix: `docs/testing-strategy.md`

## 3. Design the app blueprint before editing

Before writing files, define:

- **Invariant monorepo contract**: `@portfolio/<name>` manifest, `tsconfig.json` extending `@portfolio/tsconfig/base.json`, Tailwind CSS v4 + `@portfolio/ui` stylesheet with exact relative `@source`, Vitest baseline, and Oxlint-compliant `src/` layout.
- **Bare skeleton + opt-in capabilities**: List only the minimal framework files plus each opted-in capability (routing, theming, localization, state/API). Do not carry over unrelated CSS, routes, content, or integrations from sibling apps.
- **Dependency alignment**: Read existing workspace manifests and the root `package-lock.json` so shared core packages (React, TypeScript, Tailwind CSS, Vitest, etc.) match already-locked ranges instead of pulling duplicate versions. Flag any net-new external dependency for explicit user approval.
- **Source coupling audit (Mode B only)**: Inventory every import, route param, provider, locale key, env var, public asset, and npm dependency used by the source feature. Decide whether shared helpers are copied minimally, inlined, or promoted to `@portfolio/ui` (only if genuinely domain-independent UI). **Never import across `apps/*`.**
- **Monorepo touchpoints and approval gates**: List root `package.json` scripts, `.oxlintrc.json` overrides (Next.js), optional `turbo.json` inputs, and any approval-gated actions (running root `npm install` to update `package-lock.json`, adding new dependencies, or modifying `vercel.json` / `.github/workflows/deploy.yml`).

## 4. Scaffold the bare workspace

1. Create `apps/<name>/` with its minimal manifest, `tsconfig.json`, framework config (`vite.config.js` or `next.config.ts` + `postcss.config.mjs`), global stylesheet (`@import 'tailwindcss'`, `@portfolio/ui/styles.css`, `@portfolio/ui/base.css`, and exact relative `@source` to `packages/ui/src/components`), and thin entry point.
2. Layer on only the opt-in capabilities agreed in step 3.
3. Add an `.env.example` if the app reads environment variables, and create `apps/<name>/README.md` documenting app-specific setup, base path, localization/theme rules, API contracts, runtime limits, and release checks.
4. Keep standard Turbo task script names (`dev`, `build`, `typecheck`, `test`, plus `preview` for Vite or `start` for Next.js).

## 5. Implement initial capability or migrate the source feature

- **Mode A (Greenfield)**: Build the initial feature/view inside-out (contracts -> operations/state -> accessible `@portfolio/ui` UI -> colocated tests), keeping `src/app/` and route wrappers thin and exposing feature modules via explicit `src/features/<feature>/index.ts` barrels when extracted.
- **Mode B (Feature-based)**: Follow [Feature-to-app migration](./references/feature-to-app-migration.md) to move or copy only the target feature into the clean workspace, activate only the opt-in capabilities that feature requires, adapt router/server boundaries if changing stacks, and cleanly update/remove source-app wiring when extracting.

## 6. Wire monorepo integration within approval gates

Follow [Monorepo wiring and validation](./references/monorepo-wiring-and-validation.md):

1. Add root `package.json` convenience scripts (`dev:<name>`, `build:<name>`, and optional `test:<name>` / `preview:<name>`).
2. For a **Next.js** app, add `apps/<name>/src/app/**/*.{ts,tsx}` to the Next.js `react/only-export-components` override in `.oxlintrc.json`.
3. Update `turbo.json` only if the new app introduces build-affecting environment variables or non-standard build outputs.
4. **Approval gates**: Obtain explicit user approval before:
   - Running root `npm install` to link the new workspace and update the single root `package-lock.json` (never create a nested `package-lock.json` inside `apps/<name>/`).
   - Adding or upgrading external npm dependencies.
   - Modifying `vercel.json`, `.github/workflows/deploy.yml`, or CI workflows.
   - Committing, pushing, or deploying.

## 7. Validate and deliver handoff

1. Inspect the diff to confirm only intended files changed, no nested lockfiles or cross-app imports exist, and existing apps remain unaffected (except planned source cleanup in Mode B Extract & Move).
2. Format changed files only:
   `npx --no-install prettier --write <changed-files>`
3. Run verification checks for the new workspace (plus the source workspace in Mode B Extract & Move) and the full repository CI checks (`lint`, `format:check`, `test`, `typecheck`, `build`). Use `npm.cmd` and `npx.cmd` on Windows if PowerShell blocks `.ps1` launchers. If root `npm install` has not been approved yet, clearly report which workspace checks are blocked pending workspace linking.
4. Report concisely in this order:
   1. Creation mode (Greenfield, Extract & Move, or Clone & Evolve), target stack, and opt-in capabilities selected.
   2. Files created and modified with a brief role for each.
   3. Source-app impact and shared-boundary decisions (Mode B).
   4. Monorepo, Oxlint, and deployment touchpoints (applied vs deferred pending approval).
   5. Exact commands executed and observed results (plus any unverified checks).
   6. Recommended follow-up (such as updating root `README.md` if it indexes workspaces, and running `sync-docs` only if monorepo-wide architecture or shared tooling changed).

## Skill boundaries

- Use **this skill** (`create-app`) to scaffold a new app workspace under `apps/` or to extract/clone an existing feature into its own standalone app.
- Use `create-feature` to build or extend a feature inside an existing app workspace.
- Use `create-ui-component` to create a net-new shared UI primitive in `packages/ui` and Storybook.
- Use `enhance-feature` to refine, harden, or clean up an existing feature or component within its current workspace boundaries.
- Use `refactor-architecture` to reorganize code within an existing app without creating a new workspace or capability.
- Use `audit-security` to audit or harden application trust boundaries, headers, or deployment/CI security.
- Use `verify-release` to validate production builds, GitHub Pages staging, `vercel.json` routing, and workspace release checklists.
- Use `sync-docs` when `README.md`, workspace READMEs, or monorepo-wide `docs/` need synchronization after structural or tooling changes.
