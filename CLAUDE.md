# CLAUDE.md

This file provides guidance to Claude Code when working with this repository.

## Project Overview

This is an npm-workspaces monorepo orchestrated by Turborepo containing a personal portfolio site, a storefront demo, a PDF sanitiser app, and a Storybook component catalog. All apps share a private `@portfolio/ui` component library.

## Workspace Map

| Workspace               | Location            | Framework                     | Dev URL                                      |
| ----------------------- | ------------------- | ----------------------------- | -------------------------------------------- |
| `@portfolio/site`       | `apps/portfolio`    | Vite + React Router           | `http://localhost:5173/portfolio/`           |
| `@portfolio/storefront` | `apps/storefront`   | Vite + Redux + TanStack Query | `http://localhost:5174/portfolio/demo/`      |
| `@portfolio/sanitiser`  | `apps/sanitiser`    | Next.js App Router            | `http://localhost:3000/portfolio/sanitiser/` |
| `@portfolio/storybook`  | `apps/storybook`    | Storybook                     | `http://localhost:6006/`                     |
| `@portfolio/ui`         | `packages/ui`       | Source-first (no build step)  | —                                            |
| `@portfolio/tsconfig`   | `packages/tsconfig` | Config only                   | —                                            |

## Essential Commands

All commands run from the repository root.

```sh
# Install (use locked dependencies)
npm ci

# Development
npm run dev                # all apps + storybook
npm run dev:portfolio      # portfolio only
npm run dev:storefront     # storefront only
npm run dev:sanitiser      # sanitiser only
npm run dev:storybook      # storybook only

# Checks
npm run lint               # Oxlint
npm run format:check       # Prettier check (all files)
npm run test               # Vitest via Turbo (all workspaces)
npm run typecheck          # TypeScript via Turbo
npm run build              # Build all apps + Storybook

# Single workspace test
npm run test --workspace=@portfolio/site
npm run test --workspace=@portfolio/storefront
npm run test --workspace=@portfolio/ui
npm run test --workspace=@portfolio/sanitiser

# Single test file
npm run test --workspace=<workspace-name> -- <path-to-test-file>

# Formatting (changed files only)
npx --no-install prettier --check <changed-files>
npx --no-install prettier --write <changed-files>
```

On Windows PowerShell, use `npm.cmd` and `npx.cmd` if the execution policy blocks `.ps1` launchers.

## Code Style

- **Language**: TypeScript everywhere.
- **Formatter**: Prettier — 2-space indentation, single quotes in JS/TS, semicolons, trailing commas.
- **Linter**: Oxlint (config in `.oxlintrc.json`).
- **Components**: PascalCase folders and files for React components in Vite apps and `@portfolio/ui`; `apps/sanitiser` uses Next.js kebab-case feature naming.
- **Tests**: Colocated `*.test.ts` / `*.test.tsx` files using Vitest + React Testing Library.
- **Stories**: Colocated alongside shared UI components in `packages/ui/src/components/`.

## Architecture Rules

- **Apps must not import another app's source.** Cross-app navigation uses normal `<a>` links, not router links.
- **Shared UI** is consumed via public entry points only: `@portfolio/ui`, `@portfolio/ui/router`, `@portfolio/ui/virtualized`. Do not import from `packages/ui/src/` directly.
- **`@portfolio/ui`** exports source directly (no build step). Consumers compile it.
- **Translations**: `apps/portfolio` and `apps/storefront` own separate i18next instances and locale files in `src/app/locales/` (keep English and Filipino in sync); `apps/sanitiser` is English-only. Do not move translations into the UI package.
- **State**: Redux Toolkit, Axios, and TanStack Query belong to the storefront only. The portfolio does not depend on them.
- **Theming**: Set `data-ui-theme="light"|"dark"` on the document root. Use semantic `ui-*` Tailwind utilities (`bg-ui-surface`, `text-ui-text-muted`, `border-ui-border`, etc.).
- **React 19**: Accept `ref` as a prop directly; do not use `forwardRef`. Do not upgrade React unless asked.

## Shared UI Styling Setup

Each consuming app must:

1. Import Tailwind once
2. Import `@portfolio/ui/styles.css`
3. Import `@portfolio/ui/base.css` in `layer(base)` (all apps in this repo do)
4. Register component sources with `@source` using a relative path to `packages/ui/src/components` (depth varies by app — e.g. `'../../../../../packages/ui/src/components'` for portfolio/storefront, `'../../../../packages/ui/src/components'` for sanitiser)

## Deployment Bases

| App        | GitHub Pages path         | Vercel path             |
| ---------- | ------------------------- | ----------------------- |
| Portfolio  | `/portfolio/`             | `/portfolio/`           |
| Storefront | `/portfolio/demo/`        | `/portfolio/demo/`      |
| Sanitiser  | `/portfolio/sanitiser/` * | `/portfolio/sanitiser/` |
| Storybook  | `/portfolio/storybook/`   | `/portfolio/storybook/` |

\* GitHub Pages serves a static handoff page; the sanitiser requires a Node.js runtime (Vercel).

## Validation Checklist

Before submitting changes, run the checks appropriate to the scope:

| Change scope                             | Required checks                                                        |
| ---------------------------------------- | ---------------------------------------------------------------------- |
| Documentation only                       | Prettier on changed files; verify relative links and heading fragments |
| One app's behavior                       | Affected tests, lint, that workspace's typecheck and build             |
| Shared UI, public exports, multiple apps | Full lint, tests, typecheck, and build                                 |
| Build tooling or deployment              | Full lint, tests, typecheck, and build                                 |

## Key Behaviors to Preserve

- Portfolio routes are registered in `apps/portfolio/src/app/router/index.tsx`; a component under `src/routes` is not reachable unless registered.
- Portfolio header shows the profile name as a home link (not section navigation). Theme + language controls on all routes.
- Storefront: failed catalog requests → empty array (not error state). Failed add/clear mutations still update local cart.
- Sanitiser: preserve both anonymisation and redaction modes, the built-in sample, finding search/filters, editable replacements, rescan retention, and explicit approval before export.
- Dialogs: accessible title, initial focus, Tab containment, Escape dismissal, scroll locking, focus restoration.
- Preserve loading/empty/error/disabled/invalid states, keyboard usability, responsive layouts, and reduced-motion behavior.

## Commits

Short lowercase subjects. Use scoped Conventional Commit forms when helpful: `fix(sanitiser): ...`, `feat(ui): ...`. Keep subjects concise.

## Required Reading

Read these guides before making changes (per AGENTS.md):

- **Every change**: [docs/validation.md](docs/validation.md)
- **App code / shared packages / tooling**: [docs/architecture.md](docs/architecture.md)
- **App or shared UI behavior**: [docs/behavior.md](docs/behavior.md)
- **Routes / deployment / base paths**: [docs/deployment.md](docs/deployment.md)
- **Shared UI integration**: [packages/ui/README.md](packages/ui/README.md)
- **Sanitiser**: [apps/sanitiser/README.md](apps/sanitiser/README.md)
