# Architecture

## Workspace and tooling

This is an npm-workspaces monorepo orchestrated by Turborepo. Run commands from
the repository root. Follow the [install instructions](../README.md#install) for
the supported Node version and the locked npm version. CI uses Node 22.

| Location            | Workspace convention   | Responsibility                                                    |
| ------------------- | ---------------------- | ----------------------------------------------------------------- |
| `apps/*`            | `@portfolio/<name>`    | Independently built Vite + React SPAs and Next.js App Router apps |
| `apps/storybook`    | `@portfolio/storybook` | Shared component documentation and previews                       |
| `packages/ui`       | `@portfolio/ui`        | Reusable components, tokens, styles, tests, and stories           |
| `packages/tsconfig` | `@portfolio/tsconfig`  | Shared TypeScript configuration                                   |

Workspace names and scripts are authoritative in each `package.json`; the root
[package.json](../package.json) is authoritative for workspace discovery and
orchestration commands. The [lockfile](../package-lock.json) records resolved
versions, while package manifests record supported ranges. For app-specific
routes, integrations, limits, and release checks, inspect the owning
`apps/<app>/README.md` alongside source and configuration.

## Application layers and dependency rules

### Stack layering

Organize apps around user capabilities so a change usually stays within one
feature.

- **Vite + React apps (`apps/*`):** `src/app/` owns bootstrap, router setup,
  layouts, app-wide providers, global styles, and optional localization
  resources. `src/routes/` holds page composition and route-specific UI.
  `src/features/<feature>/` owns independent user capabilities and exposes a
  public `index.ts`. Optional `src/shared/` holds feature-independent UI,
  content, helpers, or client stores reused within that app.
- **Next.js App Router apps (`apps/*`):** `src/app/` owns pages, layouts,
  styles, and thin HTTP route adapters under `api/`. `src/features/<feature>/`
  owns the user workflow, UI, hooks, schemas, Server Actions, queries, services,
  and background jobs. `src/server/` owns server-only integrations (`import 'server-only';`),
  and `src/lib/` holds app-local helpers. If a feature's public `index.ts`
  exports server-only modules alongside UI, reserve that barrel for server
  callers and expose a separate client-safe entry point when external browser
  code needs imports.
- **Shared packages (`packages/*` and Storybook):** Shared packages stay
  independent of app code. Consuming apps compile the source-first
  `@portfolio/ui` package, which exports UI and styles and isolates optional
  integrations (`react-router-dom`, `@tanstack/react-virtual`) behind dedicated
  subpath entry points and peer dependencies. Storybook discovers colocated UI
  stories through its [configuration](../apps/storybook/.storybook/main.ts).
  `@portfolio/tsconfig` exports `base.json` for shared compiler settings.

### Layer responsibilities

- **`app/`** owns bootstrap, routing, layouts, app-wide providers, and their
  configuration. It composes features into pages and wires integrations between
  them. Vite keeps page composition in `routes/`. Next.js keeps pages and HTTP
  route adapters in `app/`.
- **`features/`** owns user capabilities. Keep business rules and
  feature-specific UI, hooks, data adapters, schemas, and contracts with the
  owning feature. Expose only the entry points outside consumers need through
  its public `index.ts`.
- **`shared/`** is an optional home for feature-independent code reused within
  one app. Add it when there is a concrete second consumer. Keep feature-owned
  contracts in their feature, even when multiple modules use them. Use
  `@portfolio/ui` for reusable UI across workspaces. Next.js apps can also use
  `lib/` for app-wide helpers and `server/` for server-only infrastructure.

### Imports and cross-feature communication

- In Vite apps, the router in `app/` imports pages from `routes/`. App setup
  and routes can both import feature entry points and app-local shared code.
  Features can import their own modules and shared code. Keep features
  independent of `app/` and `routes/` modules. Shared code depends only on
  other shared modules and declared packages.
- Compose sibling features in the owning route or app entry point. Pass data
  down through typed props and pass actions through callbacks. For state that
  outlives one page, keep one owner and use its public hooks, actions, or
  selectors. See [State management](state-management.md) for choosing that
  owner.
- A feature may call another feature directly when the operation belongs to
  the called feature and the dependency is one-way. Import its public
  `index.ts` and keep private modules and dependency cycles out of that path.
  Use relative imports for feature internals. Prefer direct composition before
  adding a wrapper or an event bus. See
  [Coding standards](coding-standards.md#imports-and-code-clarity).
- Across workspaces, import declared packages through their public exports.
  Keep each app's source strictly private to its workspace — never import
  across `apps/*`. In Next.js apps, server entries can reach server-only
  feature operations and `server/` integrations, while browser code uses Server
  Actions or HTTP routes and imports only client-safe modules. See
  [API design](api-design.md) and [Security](security.md).

### Exceptions and incremental adoption

- Keep small, route-specific behavior colocated. Extract a feature when a
  capability gains an independent workflow or a second route needs it. Move
  app-local shared code when reuse is clear. Introduce folders and public
  exports as callers need them.
- [Oxlint](../.oxlintrc.json) restricts deep feature imports, imports from
  `features/`, `lib/`, and `server/` into `app/` and `routes/`, and imports
  from `shared/` into `app/`, `routes/`, and `features/`. Its
  `import/no-cycle` rule checks for cycles. Review boundary imports that fall
  outside configured patterns and record temporary exceptions at the boundary
  with their reason and removal criteria.

See [Feature structure](feature-structure.md) for folder conventions,
[Component guidelines](component-guidelines.md) for React composition, and
[Performance](performance.md) for rendering and loading guidance.

## Build configuration

- Root scripts in [package.json](../package.json) select workspace tasks.
  [turbo.json](../turbo.json) defines task dependencies, cached outputs, and
  environment inputs. Vite apps and Storybook write production output to each
  workspace's `dist/`. Next.js apps write runtime builds to `.next/`. Apps
  compile `@portfolio/ui` from source.
- Declare build-affecting environment variables in Turbo's `env` list so they
  are passed to tasks in strict mode and included in cache keys.
  `STORYBOOK_BASE_PATH` selects Storybook's asset base, and `VERCEL` is a build
  input because it selects Storybook's Vercel subpath default when
  `STORYBOOK_BASE_PATH` is unset.
- Treat client build-time variables (`VITE_*`, `NEXT_PUBLIC_*`) as public and
  keep runtime secrets strictly server-side. Inspect each app's `.env.example`
  and `README.md` for workspace-specific build or runtime variables. See
  [Security](security.md#secrets-and-deployment) for configuration boundaries
  and [Testing strategy](testing-strategy.md#choosing-checks) for build checks.

## Routing and deployment

See the root [README](../README.md#deployment), [vercel.json](../vercel.json),
and [the Pages workflow](../.github/workflows/deploy.yml) for the concrete
public paths, artifact layout, and active services in this repository.

### GitHub Pages staging

- GitHub Pages serves static Vite builds and Storybook from their configured
  subpath bases. Preserve each app's configured `base` / `basePath` and use
  standard browser links (`<a>` or `@portfolio/ui` `Link`) when navigating
  across apps.
- GitHub Pages supports one site-level `404.html` fallback for client-side SPA
  routing at the primary static app root. Unknown or unbuilt nested paths under
  other static subpaths fall back to that site-level `404.html`.
- Because GitHub Pages cannot host a Node.js server, Next.js or server-backed
  apps stage a lightweight static handoff page at their subpath, optionally
  redirecting to a separately hosted HTTPS deployment URL configured via a
  repository Actions variable.

### Vercel services

The root [vercel.json](../vercel.json) configures multiple workspace apps as
services inside a single Vercel project (or an individual Next.js workspace may
also define its own standalone `vercel.json` for separate hosting). Import the
repository with Root Directory set to the repository root and select a
supported Node.js **22.x** patch release. Each service installs from the root
lockfile with `npm ci` and runs its own workspace build; shared UI source is
included through npm workspaces.

Follow these routing invariants when maintaining or adding services in
[vercel.json](../vercel.json):

- Place more specific subpath prefixes **before** broader catch-all prefixes.
- Match explicit trailing-slash roots before descendant `:path(.*)` rules (which
  preserve trailing slashes in captured paths).
- For static **Vite** services under a subpath prefix, strip the public prefix
  in a service-scoped route before `{ "handle": "filesystem" }`, then fall back
  to `/index.html` if the app uses client-side routing. The browser keeps its
  original URL and router base.
- For **Storybook**, serve static files without an SPA fallback. Storybook
  selects its Vercel subpath automatically when `VERCEL=1`, with an explicit
  `STORYBOOK_BASE_PATH` taking precedence.
- For **Next.js** services, forward the full path because `next.config.*`
  `basePath` already includes the public prefix; do not add an SPA catch-all
  rewrite.
- Cross-app navigation uses public browser links. Any future server-to-server
  call between Vercel services should use a caller-side service binding with the
  injected URL read at runtime. See
  [Vercel service routing](https://vercel.com/docs/services/routing) and
  [service bindings](https://vercel.com/docs/services/bindings).

With the Vercel CLI installed, run `vercel dev` from the repository root
(`vercel dev --local` avoids cloud authentication) to test combined services
and routing locally. Open each configured public path, reload client routes,
verify assets and Storybook iframes, and follow each server-backed app's
`README.md` for required backend services and webhooks.

### Release workflow

1. Configure the repository's Pages source as GitHub Actions. Check any
   protection rules on the `github-pages` environment and complete the checks
   in [Testing strategy](testing-strategy.md).
2. Merge the reviewed change into `main`. [CI](../.github/workflows/ci.yml)
   runs on pull requests targeting `main` and pushes to `main`. It installs
   with `npm ci`, then runs `lint`, `format:check`, `test`, `typecheck`, and
   `build`.
3. After a successful CI run for a push to `main`,
   [the deployment workflow](../.github/workflows/deploy.yml) checks out that
   run's `head_sha`, rebuilds with the configured Pages Storybook base, stages
   static apps and handoff pages, and uploads the assembled `dist/` artifact.
4. The deploy job publishes the artifact using the `github-pages` environment.
   Record the deployed commit and workflow result, then complete the
   [release checks](testing-strategy.md#release-checks) and each owning app's
   `README.md` checks against the reported URL.

The build job has read access to repository contents. The deploy job has
`pages: write` and `id-token: write`. Deployments share a branch concurrency
group with `cancel-in-progress: false`. Confirm the deployed commit when
several changes reach `main` close together.

### Reproduce a Pages build

The default local Storybook build uses `/`. A Pages build sets
`STORYBOOK_BASE_PATH` to the path declared in
[the deployment workflow](../.github/workflows/deploy.yml). Keep
`STORYBOOK_BASE_PATH` and `VERCEL` declared in [turbo.json](../turbo.json) so
Turbo forwards them in strict mode and includes them in build cache keys.

From the repository root in PowerShell, after installing dependencies:

```powershell
$env:STORYBOOK_BASE_PATH = '<configured-pages-storybook-base>'
npm run build
Remove-Item Env:STORYBOOK_BASE_PATH
```

Use `npm.cmd` if PowerShell blocks `npm.ps1`. Clear the variable after the
build so later local Storybook builds use their default base. To assemble the
Pages artifact locally, follow the staging commands in
[the deployment workflow](../.github/workflows/deploy.yml).

### Failed releases and rollback

- If CI fails, fix the failing check before merging. If deployment fails after
  CI, inspect the build/deploy logs and the `github-pages` environment for
  configuration or approval requirements. For a transient failure, retry the
  failed workflow only after confirming its commit is still the intended
  release.
- For a published regression, create a revert of the responsible change on a
  new branch, open a pull request, and merge it through the normal CI process.
  The successful push to `main` triggers a new deployment. Preserve subsequent
  valid changes and follow the team's review policy when reverting a merge
  commit.
- After rollback, confirm the deployed commit and repeat the affected
  [release checks](testing-strategy.md#release-checks). Rerunning a previous
  deployment checks out its original CI commit and can publish stale code.
