# Portfolio monorepo agent engineering

Read [RULES.md](RULES.md) and check the [project learnings](.agents/memory/README.md)
before choosing an approach. Inspect the relevant workspace code, tests,
manifests, root [package-lock.json](package-lock.json), and working tree before
changing behavior.

## Codebase orientation

- **Workspaces (`npm@12.2.1` + Turborepo, Node `22.22.2+` or `24.15.0+`):**
  - `apps/portfolio` (`@portfolio/site`, [README](apps/portfolio/README.md)): Vite + React 19 SPA at `/portfolio/` (`src/app/`, `src/routes/`, `src/shared/`), using React Router (`BrowserRouter` basename), `i18next` (`en`/`fil`), React Hook Form, and Zod.
  - `apps/tic-tac-toe` (`@portfolio/tic-tac-toe`, [README](apps/tic-tac-toe/README.md)): Vite + React 19 SPA at `/portfolio/tic-tac-toe/` (`src/app/`, `src/features/tic-tac-toe/`, `src/shared/lib/`), with offline solo AI and optional `@supabase/supabase-js` Realtime online rooms/lobby (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` or `VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY`).
  - `apps/storybook` (`@portfolio/storybook`): Storybook 10 (`@storybook/react-vite`) catalog for `@portfolio/ui` stories (`STORYBOOK_BASE_PATH` / Vercel `/portfolio/storybook/`).
  - `packages/theme` (`@portfolio/theme`): Shared light/dark `ThemeProvider` and theme hook (`./src/index.ts`).
  - `packages/ui` (`@portfolio/ui`, [README](packages/ui/README.md)): Source-compiled shared UI primitives and theme tokens. Import strictly through declared `package.json` `exports` (`@portfolio/ui`, `@portfolio/ui/router`, `@portfolio/ui/virtualized`, `@portfolio/ui/styles.css`, `@portfolio/ui/base.css`)—never via relative paths into `packages/ui/src/*`.
  - `packages/tsconfig` (`@portfolio/tsconfig`): Shared strict TypeScript base config (`base.json`).
- **Boundaries, aliases, and cross-app invariants:**
  - `@/*` resolves to `./src/*` inside `apps/portfolio` and `apps/tic-tac-toe`. [`.oxlintrc.json`](.oxlintrc.json) enforces `app`/`routes` -> `features` (via feature `index.ts`) -> `shared` and `import/no-cycle`.
  - Update `en.ts` and `fil.ts` together in `apps/portfolio/src/app/locales/` and `apps/tic-tac-toe/src/app/locales/` for visible copy, accessible labels, validation errors, and announcements, and preserve `ThemeProvider` light/dark parity (`data-ui-theme`, `dark`, `theme-color`).
  - Dual-host routing is configured in [`vercel.json`](vercel.json) (multi-service subpath rewrites + prefix-stripping routes) and [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) (GitHub Pages artifact staging).
  - Ignored/generated paths: `node_modules/`, `.turbo/`, `.vercel/`, workspace `dist/`, and `*.local` env files. Keep the root `package-lock.json` authoritative and add dependencies to the owning workspace.
- **Verification commands** (run from repo root; use `npm.cmd` / `npx.cmd` on PowerShell when `.ps1` shims are blocked):
  - `npm run lint` (`oxlint .`) and `npm run format:check` (`npx --no-install prettier --write <changed-files>` to format edits).
  - `npm run test` (or `npm run test --workspace=@portfolio/site`, `@portfolio/tic-tac-toe`, `@portfolio/theme`, `@portfolio/ui`), `npm run typecheck`, and `npm run build` (matched in [`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Working guidance

Load a project skill when the user explicitly invokes it or when its workflow
materially helps with a complex or high-risk task. Handle routine edits,
straightforward fixes, and ordinary checks with the existing project conventions.
Start with the most relevant skill and load another only when a distinct need
emerges. Judge by uncertainty, risk, and scope, even for a small diff.

- Follow the [codebase navigation rules](RULES.md#navigate-the-codebase) when
  locating owners, tracing consumers across barrels, workspace exports, or
  aliases, or checking the blast radius of a change.
- Follow the [project learnings index](.agents/memory/README.md) and
  [memory workflow](RULES.md#learn-from-mistakes) across both git-tracked and
  local agent memory before starting and before closing a task.
- Use [Git Commit, Push, and Pull Request](.agents/skills/git-commit-push/SKILL.md)
  when asked to stage, commit, push, or open a pull request for the current
  task's changes. Use short lowercase commit subjects and follow
  [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md) for pull
  requests.

## React projects

Follow each workspace's established tooling, runtime, browser support, and
README rules. Before changing workspace or project-wide structure, assess its
workflows, existing conventions, and deployment constraints. Use the
[architecture reference](.agents/skills/react-web-engineering/references/project-architecture.md)
to compare the options that fit and verify the chosen approach.
Follow the [tech guardrails](docs/guardrails/README.md) for
[architecture boundaries](docs/guardrails/foundations/architecture.md),
[security boundaries](docs/guardrails/foundations/security.md),
[performance defaults](docs/guardrails/foundations/performance.md),
[accessibility defaults](docs/guardrails/foundations/accessibility.md),
[UI craft defaults](docs/guardrails/foundations/ui-craft.md),
[testing defaults](docs/guardrails/foundations/testing.md),
[error-handling defaults](docs/guardrails/foundations/error-handling.md),
[routing and URL state defaults](docs/guardrails/foundations/routing-and-url-state.md),
[release and deployment defaults](docs/guardrails/foundations/release-and-deployment.md),
and per-technology rules across React, TypeScript, Tailwind CSS, Lucide React,
React Hook Form, and Zod.

- Use [React Web Engineering](.agents/skills/react-web-engineering/SKILL.md) for
  new workspace app setup, prototype-to-React migration, architecture decisions,
  cross-feature refactors, or dependency changes with compatibility or migration
  risk.
- Use [React UI from Image](.agents/skills/react-web-ui-from-image/SKILL.md)
  when turning a screenshot or mockup region into a reusable React component.
- Use [React Web Testing](.agents/skills/react-web-testing/SKILL.md) when
  verification requires designing coverage for a critical browser workflow,
  a hard-to-reproduce regression, or a capacity risk.
- Use [React UI Review](.agents/skills/react-web-ui-review/SKILL.md) for visual
  reviews, reference matching, or layout defects that span viewports.
- Use [React Web Accessibility](.agents/skills/react-web-accessibility/SKILL.md)
  for accessibility audits or changes to complex keyboard, focus, announcement,
  or custom widget behavior.
- Use [React Web Performance](.agents/skills/react-web-performance/SKILL.md) for
  measured performance investigations or changes with a credible risk to a
  critical loading or interaction path.
- Use [React Web Security](.agents/skills/react-web-security/SKILL.md) for
  targeted security reviews or changes to how an app enforces trust boundaries.
- Use [React Production Debugging](.agents/skills/react-web-production-debugging/SKILL.md)
  for failures in production or staging and regressions after a release.
- Use [React Release Verification](.agents/skills/react-web-release-verification/SKILL.md)
  when preparing a release, verifying a deployment, or validating deployed
  changes to CI, hosting, routing, or environment configuration.

Keep the monorepo's established stack—React 19, TypeScript, Tailwind CSS 4,
`@portfolio/ui` tokens and primitives, `lucide-react`, Vite, React Router,
React Hook Form, Zod, `i18next`, `@supabase/supabase-js` Realtime,
`@tanstack/react-virtual`, Vitest, Storybook, Oxlint, and Prettier—and the
committed root `package-lock.json` authoritative during routine changes. Do not
introduce additional client-store, server-cache, or HTTP libraries unless
explicitly requested; follow
[dependency version guidance](.agents/skills/react-web-engineering/references/dependency-versions.md)
only during new workspace scaffolding or an authorized upgrade.
