# Routing and deployment

Read this guide before changing routes, navigation, base paths, builds, hosting,
or deployment workflows. See [AGENTS.md](../AGENTS.md) for the repository entry
point and other required guides. See [README.md](../README.md#deployment) for build
outputs and the deployment artifact layout.

- The portfolio, storefront, and Storybook are served under `/portfolio/`,
  `/portfolio/demo/`, and `/portfolio/storybook/` on GitHub Pages. The sanitiser
  requires a Node.js host at `/portfolio/sanitiser/`; GitHub Pages only serves a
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

## Current routing limitations

The storefront's [home link](../apps/storefront/src/app/App.tsx) currently targets
`http://localhost:5173/` in development and `/` in production. Vite redirects the
development URL to `/portfolio/`; the production link leaves the project site
instead of returning to `/portfolio/`. Use the explicit portfolio URL from the
[development table](../README.md#development) or `/portfolio/` on the deployed host
when checking the portfolio separately. This is a documented implementation
limitation, not the intended cross-app navigation contract. The portfolio's
selected-work links are currently hidden, and the sanitiser has no cross-app
navigation.

## Release workflow

1. Configure the repository's Pages source as GitHub Actions. Check any protection
   rules on the `github-pages` environment and complete the checks in
   [Validation](validation.md).
2. Merge the reviewed change into `main`. [CI](../.github/workflows/ci.yml) runs on
   pull requests targeting `main` and pushes to `main`; it installs with `npm ci`,
   then runs lint, tests, typecheck, and build.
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

Build the container from the repository root:

```sh
docker build -f apps/sanitiser/Dockerfile -t portfolio-sanitiser .
docker run --rm -p 3000:3000 -v sanitiser-data:/data portfolio-sanitiser
```

The app listens on port 3000 and serves the configured
`/portfolio/sanitiser/` base. Put it behind an HTTPS reverse proxy and mount a
persistent writable volume at `/data`. Configure the repository Actions variable
`SANITISER_PUBLIC_URL` with the full public app URL, including the base path and
trailing slash, to enable the Pages handoff redirect. Without that variable, the
Pages route displays that the backend has not been deployed.

This implementation uses Node's built-in SQLite, local files, and a worker
thread. Run one long-lived instance with its persistent volume. Do not scale it
across instances with separate local disks or use an ephemeral serverless
filesystem. Put it behind an HTTPS reverse proxy that applies request size and
rate limits. The app does not include login accounts, public-service abuse
controls, or configuration for a hosting account, reverse proxy, TLS certificate,
domain, or persistent disk.

## Release checks

Check the built site at its deployed base and record any verification that could
not be completed:

- Open `/portfolio/`, `/portfolio/demo/`, `/portfolio/storybook/`, and
  `/portfolio/sanitiser/` directly and reload each. Check the browser console and
  network panel for missing scripts, styles, images, or base-path errors. Open a
  component story as well as the Storybook manager.
- Follow the storefront's home link and account for the
  [current routing limitation](#current-routing-limitations). Open the résumé and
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

The Vite preview servers validate their own app builds. Run the sanitiser as a
Node process or container with a persistent data directory. Production cross-app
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
