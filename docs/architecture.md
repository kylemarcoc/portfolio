# Architecture

## Workspace and tooling

This is an npm-workspaces monorepo orchestrated by Turborepo. Run commands from the
repository root. Follow the [install instructions](../README.md#install) for the
supported Node version and the locked npm version. CI uses Node 22.

| Location            | Workspace               | Responsibility                                          |
| ------------------- | ----------------------- | ------------------------------------------------------- |
| `apps/portfolio`    | `@portfolio/site`       | Personal portfolio and online Tic Tac Toe               |
| `apps/storefront`   | `@portfolio/storefront` | Catalog demo, cart, API integration, and translations   |
| `apps/sanitiser`    | `@portfolio/sanitiser`  | Next.js UI and Node API for temporary PDF sanitisation  |
| `apps/storybook`    | `@portfolio/storybook`  | Shared component documentation and previews             |
| `packages/ui`       | `@portfolio/ui`         | Reusable components, tokens, styles, tests, and stories |
| `packages/tsconfig` | `@portfolio/tsconfig`   | Shared TypeScript configuration                         |

Workspace names and scripts are authoritative in each `package.json`; the root
manifest is authoritative for workspace discovery and orchestration commands.
The lockfile records resolved versions, while package manifests record supported
ranges. Refer to source and configuration when inspecting the architecture.

## Application layers and dependency rules

### Current architecture

- **Portfolio and storefront** use React with Vite and React Router. Their
  `src/app/` directories own app setup, and `src/routes/` holds page composition.
  Portfolio home sections live with their route. The game page consumes the
  public [Tic Tac Toe module](../apps/portfolio/src/features/tic-tac-toe/index.ts).
  The portfolio's `src/shared/` holds UI, content, and helpers reused within
  the app. The storefront's shop page and store setup consume the public
  [cart module](../apps/storefront/src/features/cart/index.ts).
- **Sanitiser** uses Next.js App Router. `src/app/` owns pages, layouts, and HTTP
  route adapters. `src/features/workflow/` owns the user workflow and its server
  operations. `src/server/` owns Node-only integrations, including Supabase,
  Inngest, and the PDF engine. `src/lib/` holds app-local helpers. The
  [workflow entry point](../apps/sanitiser/src/features/workflow/index.ts)
  serves server-side callers and exports both the workflow UI and server operations.
- **Shared packages** are independent of app code. Consumers compile the
  source-first `@portfolio/ui` package, which exports UI and styles and declares
  React, React Router, and virtualization compatibility through peer dependencies.
  Storybook discovers colocated UI stories through its
  [configuration](../apps/storybook/.storybook/main.ts). `@portfolio/tsconfig`
  exports `base.json` for shared compiler settings.

### Recommended target

Organize growing apps around user capabilities. Keep each capability's UI,
behavior, and contracts together so a change can usually stay within one feature.

- **`app/`** owns bootstrap, routing, layouts, app-wide providers, and their
  configuration. It composes features into pages and wires integrations between
  them. Vite keeps page composition in `routes/`. Next.js keeps pages and HTTP
  route adapters in `app/`.
- **`features/`** owns user capabilities, such as the storefront cart or the
  sanitiser workflow. Keep business rules and feature-specific UI, hooks, data
  adapters, and contracts with the owning feature. Expose only the entry points
  that outside consumers need through its public `index.ts`.
- **`shared/`** is an optional home for feature-independent code reused within
  one app. Add it when there is a concrete second consumer. Keep feature-owned
  contracts in their feature, even when multiple modules use them. Use
  `@portfolio/ui` for reusable UI across workspaces. The sanitiser can continue
  using `lib/` for app-wide helpers and `server/` for server-only infrastructure.

### Imports and cross-feature communication

- In Vite apps, the router in `app/` imports pages from `routes/`. App setup
  and routes can both import feature entry points and app-local shared code.
  Features can import their own modules and shared code. Keep features
  independent of app and route modules. Shared code depends only on other
  shared modules and declared packages.
- Compose sibling features in the owning route or app entry point. Pass data
  down through typed props and pass actions through callbacks. For example, if
  catalog and cart become separate storefront features, `ShopPage` can wire a
  product selection to a public cart action. For state that outlives one page,
  keep one owner and use its public hooks, actions, or selectors. See
  [State management](state-management.md) for choosing that owner.
- A feature may call another feature directly when the operation belongs to
  the called feature and the dependency is one-way. Import its public
  `index.ts` and keep private modules and dependency cycles out of that path.
  Use relative imports for feature internals. Prefer direct composition before
  adding a wrapper or an event bus. See [Coding standards](coding-standards.md#imports-and-code-clarity).
- Across workspaces, import declared packages through their public exports.
  Keep each app's source private to that workspace. In the sanitiser, server
  entries can reach workflow operations and `server/` integrations. Browser code
  uses Server Actions or HTTP routes and imports client-safe modules. If a
  feature's public barrel exports server-only modules, use it in server code and
  expose a separate client-safe entry point when an outside browser consumer
  needs one. See [API design](api-design.md#sanitiser) and [Security](security.md).

### Exceptions and incremental adoption

- The storefront shop route imports the app store's types. Keep this dependency
  at the app and route composition layer. When extracting a feature, pass data
  or actions in through its public interface and leave app wiring with the route.
  Keep the route and its public behavior stable as ownership moves.
- Keep small, route-specific behavior colocated. Extract a feature when a
  capability gains an independent workflow or a second route needs it. Move
  app-local shared code when reuse is clear. Introduce folders and public
  exports as callers need them.
- [Oxlint](../.oxlintrc.json) restricts common deep feature imports, imports
  from feature, lib, and server modules into app wiring and routes, and imports
  from shared modules into app wiring, routes, and features. Its
  `import/no-cycle` rule checks for cycles. Review boundary imports that fall
  outside the configured patterns. Record exceptions at the boundary with
  the reason and removal criteria when temporary.

See [Feature structure](feature-structure.md) for folder conventions,
[Component guidelines](component-guidelines.md) for React composition, and
[Performance](performance.md) for rendering and loading guidance.

## Build configuration

- Root scripts in [package.json](../package.json) select workspace tasks.
  [turbo.json](../turbo.json) defines dependencies, cached outputs, and environment
  inputs. Vite and Storybook write to each app's `dist/`. The sanitiser writes its
  Next.js runtime build to `apps/sanitiser/.next/`.
- Declare build-affecting environment variables in Turbo's `env` list so they are
  passed to tasks in strict mode and included in cache keys. `STORYBOOK_BASE_PATH`
  selects Storybook's asset base. `VERCEL` is also a build input because it affects
  Storybook's default base and the Vite apps' development links.
- Tic Tac Toe reads its public Supabase configuration at portfolio build time.
  The committed Turbo build inputs and Pages workflow omit those variables.
  The Vercel portfolio service calls its workspace build directly and can
  receive those values as build environment variables.
  [Portfolio environment configuration](../README.md#environment-configuration)
- Keep runtime secrets on the server. See [Security](security.md#secrets-and-deployment)
  for configuration boundaries and [Testing strategy](testing-strategy.md#choosing-checks)
  for build and deployment checks.

## Routing and deployment

See [the README](../README.md#deployment) for build outputs and the Pages
artifact layout.

- GitHub Pages serves the portfolio, storefront, and Storybook under
  `/portfolio/`, `/portfolio/storefront/`, and `/portfolio/storybook/`. It serves
  a handoff page at `/portfolio/sanitiser/` for the separately hosted Next.js
  Node.js runtime. Preserve these bases and use standard links across apps.
- GitHub Pages has one site-level 404 fallback, which serves the portfolio. The
  portfolio router can render `/portfolio/tic-tac-toe` from that fallback.
  The deployed app roots have static files, but unknown or unbuilt nested paths under
  `/portfolio/storefront/` or `/portfolio/storybook/` fall back to the portfolio. The
  sanitiser handoff is a single static page. Its runtime host serves the Next.js
  routes and API at the configured base path.
- For Pages build changes, check [the deployment workflow](../.github/workflows/deploy.yml).
  It stages the portfolio at the artifact root, storefront under `storefront/`, Storybook under
  `storybook/`, and a sanitiser handoff page under `sanitiser/`, with
  `STORYBOOK_BASE_PATH=/portfolio/storybook/` during the build. The optional
  `SANITISER_PUBLIC_URL` repository Actions variable sets the HTTPS runtime URL
  and enables an automatic redirect from the handoff page.

### Cross-app navigation

The storefront's [home link](../apps/storefront/src/app/App.tsx) returns to
`/portfolio/` on the deployed origin. Standalone Vite development uses the
portfolio's port 5173. Under `vercel dev`, links use the shared origin.
The portfolio's selected-work links remain hidden, and the sanitiser has no
cross-app navigation. Tic Tac Toe is reachable by direct URL while its
header navigation link is hidden.

### Vercel services

The root [vercel.json](../vercel.json) builds all four apps as services in one
Vercel project. Import the repository with Root Directory set to the repository
root, and select a supported Node.js **22.x** patch release. Keep build and
install overrides in the service definitions.
Each service installs from the root lockfile with `npm ci` and runs its own
workspace build; shared UI source is included through npm workspaces.

| Service      | Public path                                                        | Build output            |
| ------------ | ------------------------------------------------------------------ | ----------------------- |
| `portfolio`  | `/portfolio/`                                                      | `apps/portfolio/dist/`  |
| `storefront` | `/portfolio/storefront/`                                           | `apps/storefront/dist/` |
| `sanitiser`  | `/portfolio/sanitiser/` (UI, API, Server Actions, Inngest webhook) | `apps/sanitiser/.next/` |
| `storybook`  | `/portfolio/storybook/`                                            | `apps/storybook/dist/`  |

All four services are public. `/` redirects temporarily to `/portfolio/`.
More specific service prefixes precede the portfolio rewrite. Requests outside
these prefixes have no matching service. Explicit app-root rules match trailing-slash
roots before descendant rules. Descendant rules use `:path(.*)` and preserve a
trailing slash in the captured path. The static services' destination `path`
selects the file lookup path. The static services also strip their public prefix
in a service-scoped route before the filesystem check.
The browser retains its original URL and React Router base. Vite
services check static files before falling back to `index.html` for client routes.
Storybook serves its static files without an SPA fallback. The Next.js service
receives the full path because its own `basePath` already includes the prefix.
See [Vercel service routing](https://vercel.com/docs/services/routing).

Storybook uses `/portfolio/storybook/` when Vercel sets `VERCEL=1`. An explicit
`STORYBOOK_BASE_PATH` still takes precedence. Clear a conflicting project override.
Both variables are Turbo build inputs. Vite exposes only the non-secret `VERCEL`
flag to choose shared-origin development links. Standalone development keeps its
existing ports. GitHub Pages bases and the release workflow remain supported.

The four services use public links for browser navigation. The portfolio game
uses Supabase Realtime in the browser, storefront calls the external DummyJSON
API, and the sanitiser calls Supabase and Inngest using server-only
configuration. Any future server calls between services need a
caller-side binding, with the injected URL read in a function at runtime.
See [API design](api-design.md) for the existing integrations.
See [service bindings](https://vercel.com/docs/services/bindings).

Configure the sanitiser's cloud services, server-only environment variables, and
public Inngest webhook using its [workspace guide](../apps/sanitiser/README.md#deploy-on-vercel).
Route all sanitiser requests to the Next.js service.

With the Vercel CLI installed, run `vercel dev` from the repository root to test
all services and routing together. `vercel dev --local` avoids cloud
authentication. Open all four public paths, reload a client route, check assets
and the storefront home link, and open a Storybook story and its iframe. Local
sanitiser workflow checks still require the development Supabase and Inngest
configuration in its guide. Verify the same URLs and webhook after deployment.

### Release workflow

1. Configure the repository's Pages source as GitHub Actions. Check any protection
   rules on the `github-pages` environment and complete the checks in
   [Testing strategy](testing-strategy.md).
2. Merge the reviewed change into `main`. [CI](../.github/workflows/ci.yml) runs on
   pull requests targeting `main` and pushes to `main`. It installs with `npm ci`,
   then runs lint, `format:check`, tests, typecheck, and build.
3. After a successful CI run for a push to `main`, deployment checks out that run's
   `head_sha`, rebuilds the site with the Pages Storybook base, and uploads the
   assembled `dist/` artifact.
4. The deploy job publishes the artifact using the `github-pages` environment.
   Record the deployed commit and workflow result, then complete the
   [release checks](testing-strategy.md#release-checks) against the reported URL.

The build job has read access to repository contents. The deploy job has
`pages: write` and `id-token: write`.
Deployments share a branch concurrency group with `cancel-in-progress: false`.
Confirm the deployed commit when several changes reach `main` close together.

### Reproduce a Pages build

The default Storybook build uses `/`. A Pages build requires
`STORYBOOK_BASE_PATH=/portfolio/storybook/`. That variable is declared in
[turbo.json](../turbo.json) so Turbo forwards it in strict mode and includes its
value in the build cache key. Keep that declaration when editing task settings.

From the repository root in PowerShell, after installing dependencies:

```powershell
$env:STORYBOOK_BASE_PATH = '/portfolio/storybook/'
npm run build
Remove-Item Env:STORYBOOK_BASE_PATH
```

Use `npm.cmd` if PowerShell blocks `npm.ps1`. Clear the variable after the build
so later local Storybook builds use their default base. Vite and Storybook outputs
remain in each app's `dist/` directory. The sanitiser's Node app is built in
`apps/sanitiser/.next/`. The Pages workflow creates a sanitiser handoff page and
copies the portfolio's `index.html` to the site-level `404.html`.

To assemble the Pages artifact locally, use the staging commands in the
[deployment workflow](../.github/workflows/deploy.yml).

### Sanitiser runtime

The sanitiser supports the combined Vercel services project above or a separate
Vercel project using Supabase PostgreSQL and private Storage, plus Inngest for
retryable PDF jobs and scheduled cleanup.
Follow the [sanitiser deployment instructions](../apps/sanitiser/README.md#deploy-on-vercel)
for schema initialization, the monorepo root setting, server-only environment
variables, webhook registration, deployment checks, and free-tier limitations.
Its configured URL remains `/portfolio/sanitiser/`.

The same [workspace guide](../apps/sanitiser/README.md#local-development-and-checks)
describes local development and the optional Docker build. Local persistent disks
and the former `SANITISER_DATA_DIR` setting are no longer used. Existing local
SQLite sessions are temporary and are not migrated.

Set the repository Actions variable `SANITISER_PUBLIC_URL` to the full public
HTTPS app URL, including its base path and trailing slash, to enable the Pages
handoff redirect. Without the variable, the Pages route displays a deployment
status message.

### Failed releases and rollback

- If CI fails, fix the failing check before merging. If deployment fails after CI,
  inspect the build/deploy logs and the `github-pages` environment for configuration
  or approval requirements. For a transient failure, retry the failed workflow
  only after confirming its commit is still the intended release.
- For a published regression, create a revert of the responsible change on a new
  branch, open a pull request, and merge it through the normal CI process. The
  successful push to `main` triggers a new deployment. Preserve subsequent valid
  changes and follow the team's review policy when reverting a merge commit.
- After rollback, confirm the deployed commit and repeat the affected
  [release checks](testing-strategy.md#release-checks). Rerunning a previous
  deployment checks out its original CI commit and can publish stale code.
