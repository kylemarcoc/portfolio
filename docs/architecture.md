# Architecture

Read this guide before changing application code, shared packages, workspace
dependencies, or frontend tooling. See [AGENTS.md](../AGENTS.md) for the repository
entry point and other required guides.

## Workspace and tooling

This is an npm-workspaces monorepo orchestrated by Turborepo. Run commands from the
repository root. Follow [README.md](../README.md#install) for the locked
installation and Node version; CI uses Node 22. Keep the single root
`package-lock.json`. Add dependencies to their owning workspace with
`npm install <dependency> --workspace=<workspace-name>`.

The root manifest temporarily overrides the docgen plugin's `glob` dependency to
`^14.0.2` for Storybook. This addresses the
[glob cancellation advisory](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)
and resolves a patched version of `minimatch` for its
[resource consumption advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249)
(verified November 7, 2026). The plugin's latest release, 0.9.1, excludes the
installed TypeScript 7.0.2 from its peer range. Remove the override when Storybook's
docgen dependency supports patched dependencies and the installed TypeScript
version. Validate with an online `npm audit --json --offline=false`; offline audit
output does not establish that registry advisories were checked.

| Location            | Workspace               | Responsibility                                          |
| ------------------- | ----------------------- | ------------------------------------------------------- |
| `apps/portfolio`    | `@portfolio/site`       | Personal portfolio, content, theme, and translations    |
| `apps/storefront`   | `@portfolio/storefront` | Catalog demo, cart, API integration, and translations   |
| `apps/sanitiser`    | `@portfolio/sanitiser`  | Next.js UI and Node API for temporary PDF sanitisation  |
| `apps/storybook`    | `@portfolio/storybook`  | Shared component documentation and previews             |
| `packages/ui`       | `@portfolio/ui`         | Reusable components, tokens, styles, tests, and stories |
| `packages/tsconfig` | `@portfolio/tsconfig`   | Shared TypeScript configuration                         |

Workspace names and scripts are authoritative in each `package.json`; the root
manifest is authoritative for workspace discovery and orchestration commands.
The lockfile records resolved versions, while package manifests record supported
ranges. Do not treat generated `dist/`, `out/`, `.next/`, or Turbo cache contents
as architecture sources.

## Frontend architecture

- Apps must not import another app's source. Keep application providers, routes,
  translations, state, and API code in their owning app.
- In the Vite apps, follow the existing `src/app`, `src/routes`, and `src/features`
  organization. Next.js apps follow the server-first, feature-based pattern below.
  Pages compose features; Server Actions validate with shared Zod schemas and
  authorize every private operation. Reads and persistence are server-only.
  Feature code may depend on shared UI, `lib`, and `server`, but must not import
  another feature's internals. Use kebab-case names and colocate feature tests.
  Add optional layers only when the implementation needs them.

The Next.js source pattern is (feature and route names vary by app):

```text
src/
|-- app/                            Routing, layouts, styles, and thin pages
|   `-- api/                        HTTP only when needed (binary files, webhooks, public APIs)
|-- features/<feature>/
|   |-- components/                 Feature UI; client boundaries for interactivity
|   |-- hooks/                      Optional interactive state and polling
|   |-- queries.ts                  Private reads; import "server-only"
|   |-- actions.ts                  Validated, authorized Server Actions
|   |-- data.ts                     Optional feature persistence; import "server-only"
|   |-- service.ts                  Optional complex domain operations; server-only
|   |-- schemas.ts                  Shared Zod input schemas
|   |-- types.ts                    Feature types
|   `-- <feature>.test.ts           Feature regression tests
|-- components/ui/                  Shared app-local UI, only if needed
|-- hooks/                          Global client hooks, only if needed
|-- lib/                            Environment-agnostic utilities
`-- server/                         Shared server-only infrastructure
    |-- db.ts                       Database connection
    |-- auth.ts                     Authentication helpers
    `-- integrations/               Optional integration adapters
```

- Redux Toolkit, Axios, and TanStack Query belong to the storefront. Preserve the
  separation between Redux cart state and Query-managed remote data.
- The portfolio and storefront own separate i18next instances and locale files.
  Do not move translations into the UI package or make either app depend on the
  other's providers.
- Consume shared UI through public entry points: `@portfolio/ui`,
  `@portfolio/ui/router`, and `@portfolio/ui/virtualized`. Keep optional router and
  virtualization dependencies out of the core UI entry point.
- `@portfolio/ui` exports source directly; it has no separate build step. Shared
  components, tests, and stories live in `packages/ui/src/components`. Update
  relevant stories when adding component variants or changing public behavior.
  Storybook configuration lives in `apps/storybook/.storybook`.
- Shared components and apps use semantic `--ui-*` tokens and `ui-*` Tailwind
  color utilities. Keep app-specific layouts and feature styling in their owning
  apps, and keep shared palette values in `packages/ui`.
- Styling integration (details in [packages/ui/README.md](../packages/ui/README.md)):
  - Consumers compile Tailwind once, import the UI stylesheet explicitly, and
    register component sources with `@source`.
  - The optional UI base stylesheet applies document defaults.
  - Preserve the document's `data-ui-theme` integration for shared UI and portaled
    components.

The portfolio, storefront, Storybook, and sanitiser apps import the shared UI
styles and optional base stylesheet, and register shared component sources with
Tailwind. The sanitiser uses Next.js App Router. Its Server Component page composes the
interactive workflow in `apps/sanitiser/src/features/workflow/components`.
`actions.ts` validates Zod inputs and delegates authorized operations to
`service.ts`; `queries.ts` reads live job state with explicit no-store semantics.
Private reads are deliberately uncached, so mutations and job updates require
no tag invalidation. `data.ts` owns workflow persistence and session lifecycle.
Shared `src/server/db.ts` and `auth.ts` provide the server-only Supabase client
and token verification. `jobs.ts` in the feature defines Inngest PDF processing
and scheduled cleanup; `src/server/integrations/pdf-engine.mjs` extracts and
renders PDFs without local disk or worker-thread dependencies. State transitions
run under a session row lock in `supabase/schema.sql`. Browser transport lives
in the feature's `client.ts`; interactive state stays in its React hook. HTTP
routes authorize direct uploads and private signed preview/export downloads;
`api/inngest` serves the signed job webhook. See the
[sanitiser guide](../apps/sanitiser/README.md) for configuration, privacy,
retention, and deployment limitations. Next.js owns navigation; the
optional `@portfolio/ui/router` entry point is only for React Router consumers.
The portfolio's `globals.css` only loads the shared styles and registers the
component sources. Shared opt-in motion utilities provide its animations, and
`RevealSection` owns scroll observation; the page owns section layout, and the
theme provider switches the shared light and dark palette. The portfolio uses shared `Header` and
`Footer` landmarks. Its `src/app/layout/AppLayout.tsx`
owns the page wrapper and renders `AppHeader` before the route outlet and
`AppFooter` after it; the router only configures routes and the deployment base.
`AppHeader` shows the profile name, theme controls, and language selection.
A shared `Container` wraps
the home page and owns its width and responsive gutters. Semantic sections own
headings and navigation targets; `RevealSection` owns reveal behavior, and shared
`Card` components group employer entries. The contact section presents direct links
beside a message form inside a shared `Card`. Employer cards use a muted surface
within the page container. Its theme provider sets `data-ui-theme` and retains the
`dark` class.

## Build configuration

- Root scripts in [package.json](../package.json) select workspace tasks;
  [turbo.json](../turbo.json) defines dependencies, cached outputs, and environment
  inputs. Vite and Storybook builds write to each app's `dist/`; the sanitiser's
  Next.js app writes its build output to `apps/sanitiser/.next/`.
- Declare environment variables that affect build output in Turbo's `env` inputs
  so they reach tasks in strict mode and participate in cache keys.
  `STORYBOOK_BASE_PATH` controls Storybook's asset base and is a build input.
  `VERCEL` is also a build input because Storybook defaults to its public service
  prefix on Vercel. See [Vercel services](deployment.md#vercel-services).
- Browser configuration and static build output are public. Keep credentials out
  of client code, public assets, and build-time values bundled into the client.
- The sanitiser uses server-only Supabase and Inngest runtime credentials,
  documented in its workspace guide. They do not affect generated build output;
  builds and tests do not need live credentials. Local environment files are
  ignored, with a committed `.env.example` template.
- Follow [Deployment](deployment.md) when changing bases or build inputs and
  [Validation](validation.md) for checks spanning workspace boundaries.

The application manifests own framework dependencies. `@portfolio/ui` declares
React and its optional router and virtualization integrations as peers because it
exports source for consumers to compile. `@portfolio/tsconfig` is configuration
only and exports `base.json`; it has no runtime entry point.

The Inngest dependency also uses a scoped `zod` override to the installed patched
4.x line (it imports the compatible `zod/v3` entry point). The scoped `rimraf`
override selects patched `glob` for its new telemetry dependency chain. Keep
these temporary overrides until upstream dependency ranges include patched
versions; verify any removal with an online npm audit and the sanitiser suite.

## React

- Use the React version installed in this repo (check the workspace `package.json`
  files and `package-lock.json`) and the idioms current for it. Avoid deprecated APIs.
- Prefer JSX to create React elements, including intrinsic tags selected at runtime
  through a capitalized variable. Use `createElement` only when JSX cannot express
  the required operation.
- Components in this repo target React 19. Accept `ref` as a prop and do not use
  `forwardRef`.
- Do not upgrade React or related dependencies unless asked.
- Before using a newer React API, confirm the installed version supports it.
  `@portfolio/ui` ships source directly to the apps, so shared components must work
  with the `react` peer range declared in `packages/ui/package.json`.
- Keep all workspaces on one React version, resolving to a single copy. When asked to
  upgrade React, upgrade it in every workspace together and check compatibility of
  `react-dom`, Redux Toolkit/`react-redux`, TanStack Query, and Testing Library.
