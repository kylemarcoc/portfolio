# Repository Agent Instructions

## Project Context

This npm-workspaces monorepo uses Turborepo. Independently built applications
live under `apps/*` (Vite + React SPAs or Next.js App Router apps). Storybook
catalogs the source-first `@portfolio/ui` package in `packages/ui`. Shared
TypeScript settings live in `packages/tsconfig`.

## Development Principles

- Inspect the working tree, target workspace (`package.json`, framework config,
  and workspace `README.md` when present), and relevant code and tests before
  editing. Preserve unrelated edits, working behavior, and public APIs unless
  the task calls for a change.
- Keep app code, tests, and translations in the owning workspace. Apps must
  never import another app's source. Use feature public APIs where established
  and consume shared UI through the public `@portfolio/ui` entry points.
- Make incremental changes. Follow nearby patterns, reuse existing utilities,
  and justify any new dependency or abstraction. Keep the single root
  `package-lock.json` and add dependencies to the owning workspace. Upgrade
  React only when requested.
- Follow each workspace's `README.md` and configuration for app-specific rules
  (localization sync, deployment base path, hidden/inactive sections,
  authentication, runtime limits, and release checks). Keep all configured
  locale files in sync in localized apps; keep English-only apps English-only.
  Preserve each app's deployment base, accessibility, responsive behavior, and
  loading, empty, and error states.
- Colocate tests and update shared UI stories when component variants or
  behavior change. Update affected guides when changing public behavior,
  exports, commands, or release steps: keep `docs/` app-agnostic for
  monorepo-wide standards and keep app-specific details in `apps/<app>/README.md`.
  Verify documentation against source and configuration.

## Documentation

Read only the guides relevant to the task and the checks it needs. The guides
describe monorepo-wide conventions and identify which rules tooling enforces.

| Task                                                                | Reference                                            |
| ------------------------------------------------------------------- | ---------------------------------------------------- |
| Architecture, dependency boundaries, routing, or deployment         | [Architecture](docs/architecture.md)                 |
| TypeScript, naming, imports, or code quality                        | [Coding standards](docs/coding-standards.md)         |
| Feature layout, module ownership, or translations                   | [Feature structure](docs/feature-structure.md)       |
| State ownership defaults: local, client, server, form, or URL state | [State management](docs/state-management.md)         |
| API clients, queries, mutations, errors, or jobs                    | [API design](docs/api-design.md)                     |
| Components, hooks, styling, accessibility, or Storybook             | [Component guidelines](docs/component-guidelines.md) |
| Profiling, data structures, rendering, bundles, or processing costs | [Performance](docs/performance.md)                   |
| Test design, validation, CI, or release checks                      | [Testing strategy](docs/testing-strategy.md)         |
| Authentication, credentials, private data, or trust boundaries      | [Security](docs/security.md)                         |

For shared UI integration, see the [UI package README](packages/ui/README.md).
For app-specific setup, architecture notes, contracts, and release checks, see
the owning workspace's `README.md` under `apps/*`.

## Skills

Use an available skill when its workflow fits the task. Ordinary development can
follow the repository guides and nearby code directly.

## Validation

Run authorized checks from the repository root. Use `npm ci` for locked installs.
See the [development commands](README.md#development) for launching all or
individual workspaces and the [validation matrix](docs/testing-strategy.md#choosing-checks)
for required checks by scope.

- Root scripts in [package.json](package.json) include `npm run lint`,
  `npm run format:check`, `npm run test`, `npm run typecheck`, and `npm run build`.
  Use the [workspace check examples](docs/testing-strategy.md#project-checks) for
  narrower validation where applicable.
- For documentation-only edits, check changed files with
  `npx --no-install prettier --check <changed-files>` and verify relative links
  and heading fragments. Use `npm.cmd` and `npx.cmd` if PowerShell blocks the
  corresponding `.ps1` launchers.
- Summarize the changes and report checks actually run, failures, skipped checks,
  unverified assumptions, and any remaining issues.

## Commits and Pull Requests

Use short lowercase commit subjects and add a scope when helpful. Pull requests
should explain the change and user impact, list validation results, link the
relevant issue, and include screenshots for visible UI changes.
