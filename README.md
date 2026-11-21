# Kyle Marco Cabiling — frontend monorepo

An npm-workspaces monorepo with three independently built apps and a Storybook
catalog.

- **Portfolio** ([workspace README](./apps/portfolio/README.md)) presents Kyle
  Marco Cabiling's experience, skills, education, résumé, and contact options,
  with light and dark themes.
- **Tic Tac Toe** ([workspace README](./apps/tic-tac-toe/README.md)) offers solo
  AI play and online multiplayer powered by Supabase Realtime, with light and
  dark themes and English/Filipino localization.
- **Sanitiser** ([workspace README](./apps/sanitiser/README.md)) lets users
  review findings in PDFs and export redacted or anonymised copies. Documents
  and sessions are temporary. Automatic detection can miss sensitive details, so
  review the full document before export.
- **Storybook** previews shared [`@portfolio/ui`](./packages/ui/README.md)
  components and their states in isolation.

## Technology stack

- **Frontend** — React 19.3.1, TypeScript, and Tailwind CSS 4. Portfolio and Tic
  Tac Toe use Vite and i18next for English and Filipino (with React Router in
  Portfolio). Storybook uses its React/Vite framework.
- **App state and data** — React state, reducers, and context, plus React Hook
  Form for the portfolio contact form.
- **Sanitiser** — Next.js App Router and a Node.js API, with Supabase
  PostgreSQL and private Storage, Inngest background jobs, and Zod validation.
- **Tooling** — npm workspaces and Turborepo, Vitest and React Testing Library
  for frontend tests, Oxlint, and Prettier. Versions are recorded in the
  [root lockfile](./package-lock.json).

## Install

Use Node.js **22.22.2+ (22.x)** to match CI's release line, or **24.15.0+ (24.x)**.
These minimums come from the locked tooling. Use **npm 12.2.1**, as
declared in [package.json](./package.json).

Install all workspaces from the repository root. npm links the local packages
from the committed root lockfile.

```sh
npm ci
```

If PowerShell blocks the npm or npx launchers, use `npm.cmd` or `npx.cmd`.

## Development

Run `npm run dev` from the root to start all four workspaces. To start just one,
use its command below.

| Workspace                | Command                   | Local URL                                      |
| ------------------------ | ------------------------- | ---------------------------------------------- |
| `@portfolio/site`        | `npm run dev:portfolio`   | <http://localhost:5173/portfolio/>             |
| `@portfolio/tic-tac-toe` | `npm run dev:tic-tac-toe` | <http://localhost:5174/portfolio/tic-tac-toe/> |
| `@portfolio/sanitiser`   | `npm run dev:sanitiser`   | <http://localhost:3000/portfolio/sanitiser/>   |
| `@portfolio/storybook`   | `npm run dev:storybook`   | <http://localhost:6006/>                       |

Vite requires ports 5173 (`@portfolio/site`) and 5174 (`@portfolio/tic-tac-toe`)
to be available. Use the URL printed by Next.js or Storybook if either selects a
different port.

### Environment configuration

Portfolio and Storybook run locally without an environment file, and Tic Tac
Toe's solo AI mode works without external configuration. To connect Tic Tac
Toe's online multiplayer to Supabase Realtime, copy
[its environment template](./apps/tic-tac-toe/.env.example) to
`apps/tic-tac-toe/.env.local` and set the public `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` values (`VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY`
from Supabase Connect snippets is also supported). Open
`/portfolio/tic-tac-toe/` to play solo against AI or create and join online
rooms. See [Architecture](./docs/architecture.md#build-configuration) for
deployed builds.

Storybook's optional `STORYBOOK_BASE_PATH` sets its asset base, and `VERCEL=1`
selects `/portfolio/storybook/` when `STORYBOOK_BASE_PATH` is unset.

For a working sanitiser session, use the
[environment template](./apps/sanitiser/.env.example) and follow the
[local setup guide](./apps/sanitiser/README.md#local-development-and-checks) to
configure `apps/sanitiser/.env.local`, initialise a development Supabase project,
and start the Inngest dev server. Keep the sanitiser's Supabase and Inngest
credentials server-side. Treat `VITE_*` and `NEXT_PUBLIC_*` values as public.
The sanitiser build and tests can run without live credentials.

## Project structure

```text
apps/
  portfolio/src/        app/ and routes/, with shared/ for portfolio-wide UI,
                        content, and helpers
  tic-tac-toe/src/      app/ shell, features/tic-tac-toe/ game module, and
                        shared/ language and storage helpers
  sanitiser/src/        app/ for Next.js pages and API routes, features/workflow/,
                        server/ for Node.js integrations, lib/ for app helpers
  storybook/.storybook/ catalog configuration
packages/
  ui/src/               shared components, styles, tests, and stories
  tsconfig/             shared TypeScript configuration
docs/                   repository guides
```

Apps consume shared UI through [`@portfolio/ui`](./packages/ui/README.md) and
keep app code in the owning workspace. Use an app-local `src/shared/` layer
when multiple parts of one app need the same feature-independent code. See
[Architecture](./docs/architecture.md#application-layers-and-dependency-rules)
and [Feature structure](./docs/feature-structure.md#stack-conventions).

For app-specific rules, contracts, and release checks, see the
[portfolio README](./apps/portfolio/README.md),
[Tic Tac Toe README](./apps/tic-tac-toe/README.md), and
[sanitiser README](./apps/sanitiser/README.md). For portfolio content changes,
start with [portfolio-data.ts](./apps/portfolio/src/shared/content/portfolio-data.ts)
and the [locale files](./apps/portfolio/src/app/locales/).

## Checks and builds

| Command                | Purpose                                                                     |
| ---------------------- | --------------------------------------------------------------------------- |
| `npm run lint`         | Lint the repository with Oxlint                                             |
| `npm run format:check` | Check formatting with Prettier                                              |
| `npm run test`         | Run the portfolio, Tic Tac Toe, sanitiser, and shared UI suites with Vitest |
| `npm run typecheck`    | Type-check the apps, Storybook, and shared UI                               |
| `npm run build`        | Build the apps and Storybook with Turbo                                     |
| `npm run preview`      | Serve the built portfolio at `http://localhost:4173/portfolio/`             |
| `npm run format`       | Format the repository with Prettier                                         |

Build before previewing. To build one workspace, use `npm run build:portfolio`,
`npm run build:tic-tac-toe`, `npm run build:sanitiser`, or
`npm run build:storybook`.

For a focused test run, pass the package name from the workspace manifest, as in
`npm run test --workspace=@portfolio/site`. Format changed files with
`npx --no-install prettier --write <changed-files>`. See the
[testing strategy](./docs/testing-strategy.md#choosing-checks) for checks by
change type.

[CI](./.github/workflows/ci.yml) runs on pull requests targeting `main` and on
pushes to `main`. It installs with `npm ci` on Node 22, then runs lint,
formatting checks, tests, type-checking, and the production build.

## Deployment

`npm run build` writes `dist/` in the portfolio, Tic Tac Toe, and Storybook
workspaces, and `.next/` in the sanitiser workspace. Apps compile the shared UI
package from source.

After CI succeeds for a push to `main`, the
[Pages workflow](./.github/workflows/deploy.yml) rebuilds the validated commit
and publishes it to [GitHub Pages](https://kylemarcoc.github.io/portfolio/).
The artifact contains the portfolio at its root, the portfolio's `404.html`
fallback, Tic Tac Toe under `tic-tac-toe/`, Storybook under `storybook/`, and
the Node.js app handoff under `sanitiser/`. The optional repository Actions
variable `SANITISER_PUBLIC_URL` points the handoff to the hosted sanitiser.

The root [`vercel.json`](./vercel.json) configures all four workspaces as
services in a single Vercel project. See the
[routing and deployment guide](./docs/architecture.md#routing-and-deployment)
for public paths, release steps, and standalone sanitiser hosting.

## Documentation

| Guide                                                  | Use it for                                           |
| ------------------------------------------------------ | ---------------------------------------------------- |
| [Architecture](./docs/architecture.md)                 | Workspace boundaries, routing, and deployment        |
| [Coding standards](./docs/coding-standards.md)         | TypeScript, naming, imports, and formatting          |
| [Feature structure](./docs/feature-structure.md)       | Feature ownership, public APIs, and translations     |
| [State management](./docs/state-management.md)         | Local, client, server, form, and URL state           |
| [API design](./docs/api-design.md)                     | API clients, queries, mutations, errors, and jobs    |
| [Component guidelines](./docs/component-guidelines.md) | Reusable UI, hooks, accessibility, and Storybook     |
| [Performance](./docs/performance.md)                   | Profiling, complexity, rendering, and loading limits |
| [Testing strategy](./docs/testing-strategy.md)         | Test coverage, local checks, CI, and release checks  |
| [Security](./docs/security.md)                         | Authorization, credentials, and data handling        |

## Contributing

Follow the [coding standards](./docs/coding-standards.md) and
[workspace boundaries](./docs/architecture.md#application-layers-and-dependency-rules).
Keep the root lockfile and add dependencies to the owning workspace. Update
English and Filipino copy together in the portfolio.

Use short lowercase commit subjects. In the
[pull request template](./.github/PULL_REQUEST_TEMPLATE.md), describe the
change and user impact, record checks run, link any related issue, and include
screenshots for visible UI changes.

For AI-assisted development, start with [AGENTS.md](./AGENTS.md) and open the
guides relevant to the task.
