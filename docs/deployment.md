# Routing and deployment

Read this guide before changing routes, navigation, base paths, builds, hosting,
or deployment workflows. See [AGENTS.md](../AGENTS.md) for the repository entry
point and other required guides. See [README.md](../README.md#deployment) for build
outputs and the deployment artifact layout.

- The portfolio, storefront, and Storybook are served under `/portfolio/`,
  `/portfolio/demo/`, and `/portfolio/storybook/` on GitHub Pages. The sanitiser
  requires a Next.js Node.js runtime (such as Vercel) at `/portfolio/sanitiser/`; GitHub Pages only serves a
  handoff page at that path because it cannot run the API. Preserve these bases
  and cross-app links. The apps are separate, so cross-app navigation uses normal
  links, not router links.
- GitHub Pages has one site-level 404 fallback, which serves the portfolio. The
  deployed app roots have static files, but unknown or unbuilt nested paths under
  `/portfolio/demo/` or `/portfolio/storybook/` fall back to the portfolio. The
  sanitiser handoff is a single static page. Its runtime host serves the Next.js
  routes and API at the configured base path.
- For Pages build changes, inspect
  [the deployment workflow](../.github/workflows/deploy.yml): it stages the
  portfolio at the artifact root, storefront under `demo/`, Storybook under
  `storybook/`, and a sanitiser handoff page under `sanitiser/`, with
  `STORYBOOK_BASE_PATH=/portfolio/storybook/` during the build. The optional
  `SANITISER_PUBLIC_URL` repository Actions variable sets the HTTPS runtime URL
  and enables an automatic redirect from the handoff page.

## Cross-app navigation

The storefront's [home link](../apps/storefront/src/app/App.tsx) returns to
`/portfolio/` on the deployed origin. Standalone Vite development uses the
portfolio's port 5173; under `vercel dev`, links use the shared origin instead.
The portfolio's selected-work links remain hidden, and the sanitiser has no
cross-app navigation.

## Vercel services

The root [vercel.json](../vercel.json) builds all four apps as services in one
Vercel project. Import the repository with Root Directory set to the repository
root, and select Node.js **22.x** on a supported current patch release. Keep build
and install overrides in the service definitions, not project-wide settings.
Each service installs from the root lockfile with `npm ci` and runs its own
workspace build; shared UI source is included through npm workspaces.

| Service      | Public path                                                        | Build output            |
| ------------ | ------------------------------------------------------------------ | ----------------------- |
| `portfolio`  | `/portfolio/`                                                      | `apps/portfolio/dist/`  |
| `storefront` | `/portfolio/demo/`                                                 | `apps/storefront/dist/` |
| `sanitiser`  | `/portfolio/sanitiser/` (UI, API, Server Actions, Inngest webhook) | `apps/sanitiser/.next/` |
| `storybook`  | `/portfolio/storybook/`                                            | `apps/storybook/dist/`  |

All four services are public in this configuration; none is internal-only. `/`
redirects temporarily to `/portfolio/`. More specific service prefixes precede
the portfolio rewrite. Requests outside these prefixes have no matching service.
Explicit app-root rules precede descendant rules, so trailing-slash roots do
not depend on zero-segment `:path*` matching. Descendant rules use `:path(.*)`
and preserve a trailing slash in the captured path. The static services'
destination `path` selects the file lookup path; the Vite services also strip
their public prefix in a service-scoped route before the filesystem check.
The browser retains its original URL and React Router base. Vite
services check static files before falling back to `index.html` for client routes.
Storybook serves its static files without an SPA fallback. The Next.js service
receives the full path because its own `basePath` already includes the prefix.
See [Vercel service routing](https://vercel.com/docs/services/routing).

Storybook uses `/portfolio/storybook/` when Vercel sets `VERCEL=1`; an explicit
`STORYBOOK_BASE_PATH` still takes precedence. Clear a conflicting project override.
Both variables are Turbo build inputs. Vite exposes only the non-secret `VERCEL`
flag to choose shared-origin development links; standalone development keeps its
existing ports. GitHub Pages bases and the release workflow remain supported.

There are no calls between these four services and therefore no bindings or bound
URL variables. Browser navigation uses public links. Storefront calls the external
DummyJSON API; sanitiser calls Supabase and Inngest using its existing server-only
configuration. `http://sanitiser.internal/` in the Server Action adapter only
constructs an in-process Request and performs no network call. Future server calls
between services must declare a caller-side binding and read its injected URL in
a function at runtime; bindings are unavailable during builds and in middleware.
See [service bindings](https://vercel.com/docs/services/bindings).

Configure the sanitiser's cloud services, server-only environment variables, and
public Inngest webhook using its [workspace guide](../apps/sanitiser/README.md#deploy-on-vercel).
Do not route sanitiser requests through an SPA fallback.

With the Vercel CLI installed, run `vercel dev` from the repository root to test
all services and routing together. `vercel dev --local` avoids cloud
authentication. Open all four public paths, reload a client route, check assets
and the storefront home link, and open a Storybook story and its iframe. Local
sanitiser workflow checks still require the development Supabase and Inngest
configuration in its guide. Verify the same URLs and webhook after deployment.

## Release workflow

1. Configure the repository's Pages source as GitHub Actions. Check any protection
   rules on the `github-pages` environment and complete the checks in
   [Validation](validation.md).
2. Merge the reviewed change into `main`. [CI](../.github/workflows/ci.yml) runs on
   pull requests targeting `main` and pushes to `main`; it installs with `npm ci`,
   then runs lint, `format:check`, tests, typecheck, and build.
3. After a successful CI run for a push to `main`, deployment checks out that run's
   `head_sha`, rebuilds the site with the Pages Storybook base, and uploads the
   assembled `dist/` artifact. A successful pull request CI run does not deploy.
4. The deploy job publishes the artifact using the `github-pages` environment.
   Record the deployed commit and workflow result, then complete the release
   checks below against the environment's reported URL.

The build job has read access to repository contents. The deploy job has
`pages: write` and `id-token: write`; it does not require a personal access token.
Deployments share a branch concurrency group with `cancel-in-progress: false`.
Confirm the deployed commit when several changes reach `main` close together.

## Reproduce a Pages build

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
remain in each app's `dist/` directory; the sanitiser's Node app is built in
`apps/sanitiser/.next/`. The Pages workflow creates a handoff page instead of
copying a static sanitiser export and copies the portfolio's `index.html` to the
site-level `404.html`.

This reproduces the build inputs but does not assemble or publish the Pages
artifact. Use the deployment workflow's staging commands as the authoritative
assembly recipe. Running those commands locally is safe; uploading or deploying
the artifact is a separate, explicitly authorized release action.

## Sanitiser runtime

The sanitiser supports the combined Vercel services project above or a separate
Vercel project using Supabase PostgreSQL and
private Storage, plus Inngest for retryable PDF jobs and scheduled cleanup.
Follow the [sanitiser deployment instructions](../apps/sanitiser/README.md#deploy-on-vercel)
for schema initialization, the monorepo root setting, server-only environment
variables, webhook registration, deployment checks, and free-tier limitations.
Its configured URL remains `/portfolio/sanitiser/`.

The same [workspace guide](../apps/sanitiser/README.md#local-development-and-checks)
describes local development and the optional Docker build. Local persistent disks
and the former `SANITISER_DATA_DIR` setting are no longer used. Existing local
SQLite sessions are temporary and are not migrated.

Set the repository Actions variable `SANITISER_PUBLIC_URL` to the full public
HTTPS app URL, including its base path and trailing slash, to enable the existing
Pages handoff redirect. Without that variable, the Pages route displays that the
backend has not been deployed.

## Release checks

Check the built site at its deployed base and record any verification that could
not be completed:

- Open `/portfolio/`, `/portfolio/demo/`, `/portfolio/storybook/`, and
  `/portfolio/sanitiser/` directly and reload each. Check the browser console and
  network panel for missing scripts, styles, images, or base-path errors. Open a
  component story as well as the Storybook manager.
- Follow the storefront's home link back to `/portfolio/`. Open the résumé and
  verify portfolio images and contact links. Keep inactive portfolio sections hidden
  during these checks.
- Switch English/Filipino in the portfolio and storefront. Verify the portfolio theme toggle and
  persisted preference, and inspect narrow and wide layouts.
- Load the catalog, filter and paginate, add items up to stock limits, change
  quantities, remove items, and clear the cart. Check dialog keyboard behavior
  described in [Behavior](behavior.md#interaction-and-accessibility).
- Check the documented network fallbacks with controlled request failures. A
  failed catalog request resolves to an empty catalog; failed add/clear requests
  still update the local cart. These are demo behaviors, not confirmation of a
  persistent server cart.
- In the sanitiser runtime, complete both modes, use the built-in sample, review
  page previews, edit and exclude findings, rescan, approve, and download the PDF
  and JSON plan. Confirm clear-session removes stored files and check the published
  handoff URL. Review the OCR and detector limitations before sharing.
- Open an unknown URL and verify the portfolio fallback. Unbuilt nested storefront
  or Storybook URLs are subject to the site-level fallback above.

The Vite preview servers validate their own app builds. Run the sanitiser with its configured Supabase and Inngest services. Production cross-app
links stay on the same origin and do not switch preview ports. To check the
combined artifact locally,
serve the staged directory under `/portfolio/` on a static host that supports the
site's 404 behavior. For example, place the staged files in a `portfolio/` folder
beneath that host's document root. Serving the artifact directly at `/` does not
match the configured asset bases. A server that rewrites every unknown URL to its
own index can hide Pages routing failures.

## Failed releases and rollback

- If CI fails, fix the failing check before merging. If deployment fails after CI,
  inspect the build/deploy logs and the `github-pages` environment for configuration
  or approval requirements. For a transient failure, retry the failed workflow
  only after confirming its commit is still the intended release.
- For a published regression, create a revert of the responsible change on a new
  branch, open a pull request, and merge it through the normal CI process. The
  successful push to `main` triggers a new deployment. Preserve subsequent valid
  changes and follow the team's review policy when reverting a merge commit.
- After rollback, confirm the deployed commit and repeat the affected release
  checks. Avoid rerunning an old successful deployment as a rollback procedure;
  that workflow checks out its original CI commit and can publish stale code.
