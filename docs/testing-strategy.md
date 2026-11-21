# Testing strategy

Use the smallest test that can catch a meaningful failure. Prioritize
user-visible behavior, business invariants, and realistic failure and recovery
paths. Add regression coverage for confirmed bugs at the layer that can
reproduce them. Cover a behavior at multiple layers only when each check
protects a different boundary. See [AGENTS.md](../AGENTS.md) for required
reading.

## Tooling by workspace type

Inspect the owning workspace's `package.json`, test config, and root
[package-lock.json](../package-lock.json) for installed versions and test
environment defaults.

| Workspace type                | Standard setup and scope                                                                                                                                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Vite + React apps & Shared UI | Vitest, React Testing Library, and `jsdom`. Import Vitest APIs explicitly, call `afterEach(cleanup)`, and use `fireEvent` unless `@testing-library/user-event` is declared in that workspace. [UI config](../packages/ui/vitest.config.ts) |
| Next.js App Router apps       | Vitest defaulting to Node (`vitest run --environment node`) for schemas, services, authorization, and isolated DB integration (such as PGlite), with `// @vitest-environment jsdom` on line 1 of browser/component test files.             |
| Storybook (`apps/storybook`)  | `@storybook/react-vite` and `@storybook/addon-docs`. Builds and type-checks shared UI stories under `packages/ui/src/components/` and has no separate Vitest script. [Storybook config](../apps/storybook/.storybook/main.ts)              |

If a workspace adopts `@testing-library/user-event` directly for richer
keyboard, typing, or pointer interactions, declare the dependency in that
workspace's `package.json`, create a `userEvent.setup()` instance per test,
and await its interactions. See
[Testing Library user-event](https://testing-library.com/docs/user-event/intro/).

## Unit, integration, and end-to-end coverage

| Layer                 | Choose it when                                                                                                                          | Reference example                                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Unit                  | A pure rule, calculation, parser, schema, or reducer can be checked with inputs and observable outputs.                                 | Colocated `<module>.test.ts` exercising pure domain rules or Zod schemas.                                               |
| Component             | A component owns accessible markup, interaction, focus, or a meaningful UI state.                                                       | [Button tests](../packages/ui/src/components/Button/Button.test.tsx) check form submission and activation behavior.     |
| Integration           | A regression depends on modules working together, such as a route and its providers, a form and adapter, or a workflow and persistence. | Route tests wrapping providers/router, or Node service tests combining actions, authorization, and an isolated test DB. |
| Browser end to end    | A critical journey depends on real navigation, browser behavior, or service wiring.                                                     | Manual [release checks](#release-checks) and app `README.md` checks. CI currently has no automated browser suite.       |
| Storybook interaction | A shared UI state or interaction is useful to reproduce in isolation with a documented story.                                           | [Button stories](../packages/ui/src/components/Button/Button.stories.tsx) document variants and loading states.         |

## Test organization

Colocate unit and component tests with their source and match the module's
stem. Use `ComponentName.test.tsx` in Vite apps and shared UI, and match the
owning workspace's filename casing (such as kebab-case in Next.js features).
Use `kebab-case.test.ts` for new utility and API modules. A hook test keeps the
hook's filename stem and uses `.tsx` when it contains a JSX wrapper. Put
feature integration tests beside the feature and route integration tests beside
the composed route.

Test imports follow the owning workspace's boundaries. A colocated test can
import its subject directly. Mocking an internal adapter from an owning app's
route tests is an allowed exception for replacing the I/O boundary. Use public
package exports to exercise cross-workspace contracts. See
[Feature structure](feature-structure.md#ui-hooks-state-and-tests),
[Coding standards](coding-standards.md#naming), and
[Architecture](architecture.md#imports-and-cross-feature-communication).

This example uses the Vite naming conventions. Keep one-off fixtures beside the
test. Reuse the owning workspace's test helper directory when one exists, or
introduce `src/test/` when several suites need the same helpers. Keep future
browser specs in the owning app's `e2e/`, organized by workflow, using
`.spec.ts` to distinguish them from Vitest unit/component suites.

```text
apps/example/
├── src/
│   ├── features/users/
│   │   ├── api/
│   │   │   ├── get-users.ts
│   │   │   └── get-users.test.ts
│   │   ├── components/
│   │   │   ├── UserForm.tsx
│   │   │   └── UserForm.test.tsx
│   │   └── hooks/
│   │       ├── useUsers.ts
│   │       └── useUsers.test.ts
│   └── test/               # Optional workspace helpers and reusable fixtures
└── e2e/                    # Proposed, only with a configured browser runner
    └── user-management.spec.ts

packages/ui/src/components/Button/
├── Button.tsx
├── Button.test.tsx
└── Button.stories.tsx
```

Add tests and directories when they serve a concrete behavior or reuse case.
This illustrative unit test checks a pure domain helper:

```ts
import { expect, it } from 'vitest';
import { calculateOrderTotal } from './order-totals';

it('sums line items and applies a valid percentage discount', () => {
  expect(calculateOrderTotal([{ priceCents: 1000, quantity: 2 }], 10)).toBe(1800);
});
```

## Frontend validation

### Components and hooks

- Exercise interactions and assert the visible result, accessible state, or
  public callback. Cover loading, empty, error, and success when the component
  owns those states. Use roles with accessible names and use labels for form
  controls. Scope repeated controls with `within` and keep test IDs for
  elements without a stable semantic query.
- Use `getByRole` for present elements, `findByRole` or another `findBy*` query
  for asynchronous appearance, and `queryBy*` for absence. Use `waitFor` for
  asynchronous assertions without a matching query, such as a callback. Trigger
  actions outside `waitFor` so a retry cannot fire them twice.
  [Testing Library queries](https://testing-library.com/docs/queries/about/)
- Test hooks through a consuming component when its behavior exposes the
  contract. Use `renderHook` with a `wrapper` for reusable hooks whose inputs,
  returned behavior, or asynchronous transitions need direct coverage. Render
  with the real required providers and substitute external dependencies. Assert
  resolved outcomes and cleanup when cancellation or unmount matters.
  [React Testing Library API](https://testing-library.com/docs/react-testing-library/api/)

This shared UI example checks whether a user action submits the host form while
the button is busy. It uses explicit Vitest imports and the public entry point:

```tsx
import type { SubmitEvent } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Button } from '@portfolio/ui';

afterEach(cleanup);

it('prevents submission until saving finishes', () => {
  const onSubmit = vi.fn((event: SubmitEvent<HTMLFormElement>) => event.preventDefault());
  const form = (loading: boolean) => (
    <form onSubmit={onSubmit}>
      <Button type="submit" loading={loading}>
        Save changes
      </Button>
    </form>
  );
  const { rerender } = render(form(true));

  const submit = screen.getByRole('button', { name: 'Save changes' });
  expect(submit.getAttribute('aria-busy')).toBe('true');
  fireEvent.click(submit);

  expect(onSubmit).not.toHaveBeenCalled();

  rerender(form(false));
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(onSubmit).toHaveBeenCalledOnce();
});
```

### APIs, state, and forms

- Exercise real request adapters against realistic transport responses. Verify
  endpoint inputs and successful mapping, plus documented failure paths such as
  malformed data, failed transport, and cancellation. Test the endpoint's
  documented response for missing or expired credentials (`401`), denied access
  (`403`), and missing resources (`404`) where applicable. Cover job and
  persistence invariants at the service layer. [API design](api-design.md#testing),
  [Security](security.md#authentication-and-authorization)
- Render stateful features with fresh providers, a fresh `QueryClient`
  (disabling retries where retry behavior is not under test), and reset or
  fresh Zustand or Redux store state per test, alongside isolated storage or
  transport doubles. Unmount consumers and clear caches, stores, or storage
  after each test. Assert the user-visible effect of updates and, where the
  feature implements them, query invalidation, optimistic updates, rollback,
  and session cleanup.
  [State management](state-management.md#testing-and-incremental-adoption),
  [TanStack Query testing](https://tanstack.com/query/v5/docs/framework/react/guides/testing)
- Drive forms through labeled inputs and submission controls, including React
  Hook Form + Zod forms where adopted. Verify accessible validation messages,
  valid submission, and any relevant submission failure, pending state, default
  values, or reset behavior.

### Accessibility and browser review

Use semantic queries and check keyboard activation, tab order, visible focus,
dialog focus entry and restoration, labels, and how validation or async results
are announced. Use the existing dialog tests for DOM-level contracts and a real
browser for focus, scrolling, and layout. Check announcement behavior with
assistive technology when it changes. For visible UI changes, inspect affected
apps or stories at relevant viewports and in all supported themes. Start dev
servers in the background, wait for readiness, and stop them after review.
Report unavailable browser or assistive-technology checks. A future axe check
can flag common markup problems alongside that manual review.
[Dialog tests](../packages/ui/src/components/PopupDialog/PopupDialog.test.tsx),
[Component accessibility](component-guidelines.md#interaction-and-accessibility),
[Storybook accessibility tests](https://storybook.js.org/docs/writing-tests/accessibility-testing)

### Storybook

Keep meaningful shared UI states in colocated stories. Reuse their args and
fixtures for demonstrations and add a `play` function when a story benefits
from a reproducible interaction. Use the story's scoped `canvas`, await its
`userEvent` actions, and await assertions from `storybook/test`. Keep
app-specific UI in feature tests unless a shared story represents a real
component contract. Cover equivalent interactions in one place unless the
embedded app adds a boundary worth testing. Running assertions as a CI job
would require a configured integration such as the Storybook Vitest addon. The
current Storybook build validates that stories bundle.
[Component guidelines](component-guidelines.md#storybook-testing-and-performance),
[Storybook interaction tests](https://storybook.js.org/docs/writing-tests/interaction-testing)

## Mocking and test data

- Substitute external I/O at one boundary per test—such as an injected
  transport double, a restored `fetch` stub, or mocked storage/event dispatch
  behind an isolated in-memory database. Keep collaborating code real when the
  test is checking integration. Consider MSW if repeated stubs leave request
  contracts untested or the same realistic responses need to be shared across
  several suites. [Vitest mocking](https://vitest.dev/guide/mocking)
- Use synthetic personal data and test-only credentials. Create mutable
  fixtures per test, restore spies and global stubs, and reset timers, storage,
  caches, fake services, and database rows as applicable. Reuse immutable input
  fixtures. Isolate tests that run a global scan so earlier fixtures cannot
  affect the result. Close database connections and other resources during
  teardown.

## Browser end-to-end testing

Run manual release checks against the built app. If recurring regression risk
justifies browser automation, start with a small Playwright proof of concept
around critical deployment or authenticated workflow boundaries. Keep reducer
cases and component variants in their faster suites. Use semantic locators and
awaited, auto-retrying assertions. Give each test its own browser context,
session, and synthetic data in an isolated environment. Avoid shared accounts,
production data, and real third-party dependencies that the journey can safely
substitute. Use dedicated test services where real service wiring is the
behavior under test.
[Playwright best practices](https://playwright.dev/docs/best-practices)

## Coverage and anti-patterns

Review missing branches against business risk, failure paths, and recent
defects. The repository has no configured coverage provider or threshold. If
coverage reports become useful, pilot a Vitest coverage provider in one
workspace and use its report to find uncovered behavior. Set a scoped threshold
only when a baseline and maintenance goal justify it. A high percentage leaves
behavior and assertion quality to be reviewed separately.
[Vitest coverage](https://vitest.dev/guide/coverage)

| Fragile check                                                                       | Prefer                                                                                                                   |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Assert a private state setter, spy on React internals, or snapshot an entire route. | Assert the visible result or public contract. Reserve small snapshots for stable, intentional output.                    |
| Stub every collaborator in an integration test.                                     | Replace the remote boundary and let the feature, providers, and data mapping run.                                        |
| Sleep after a click or find a field by a CSS class and array index.                 | Query by role or label and await the resulting state. Advance a controlled clock only when time is part of the behavior. |
| Depend on a previous test's room, session, or mock response.                        | Create fresh data and restore state after each test.                                                                     |
| Repeat the same expected result at every layer.                                     | Put the rule in the smallest capable test and reserve broad checks for the wiring they uniquely exercise.                |

## Project checks

See [README.md](../README.md#checks-and-builds) for repository-wide check and
build commands and their coverage. Discover `<workspace-name>` from the owning
`package.json` under `apps/*` or `packages/*`, and start with affected checks:

- Run `npm run test --workspace=<workspace-name>` for one workspace (Storybook
  has no Vitest `test` script).
- To run one test file, pass its workspace-relative path, as in
  `npm run test --workspace=@portfolio/ui -- src/components/Button/Button.test.tsx`.
- Run `npm run typecheck --workspace=<workspace-name>` and
  `npm run build --workspace=<workspace-name>` for targeted compilation checks
  (Next.js `typecheck` runs `next typegen && tsc --noEmit`).
- Format changed files with `npx --no-install prettier --write <changed-files>`.
- Start Storybook with `npm run dev:storybook`. See
  [README.md](../README.md#development) and each app's `README.md` for dev
  servers, URLs, and workspace-specific manual verification.

Run full repository lint, tests, typecheck, and build for changes spanning
multiple apps, shared UI exports, tooling, or deployment.

For documentation-only changes, check formatting and relative links.
Application checks are unnecessary unless the documentation changes executable
examples or configuration that needs verification.

The repository has no dedicated Markdown link-check script. For documentation
changes, inspect every relative target from the document that contains it and
confirm heading fragments against the target's rendered heading. Do not
interpret site-root application URLs as repository file paths.

## Choosing checks

| Change                                      | Required checks                                                                                                      |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Documentation only                          | Prettier on changed files; verify relative file links and heading fragments                                          |
| One app's behavior                          | Affected tests, lint, that workspace's typecheck and build; inspect visible changes                                  |
| Shared UI, public exports, or multiple apps | Repository lint, tests, typecheck, and build; review affected stories and consumers                                  |
| Build tooling or deployment                 | Repository lint, tests, typecheck, and build; reproduce the Pages build when base paths or environment inputs change |

Use the installed formatter without fetching another version:

```sh
npx --no-install prettier --check <changed-files>
```

The file list is a placeholder; supply the actual paths. On PowerShell hosts
that block `.ps1` launchers, use `npm.cmd` and `npx.cmd`. Check local Markdown
links relative to each document's directory and verify that heading fragments
exist in their target documents. Documentation must describe the current source
and scripts; do not mark proposed behavior as implemented.

When a documentation change includes a command example, compare it with the
owning manifest or workflow and run safe local examples when practical. Do not
run deployment, publishing, credential, or other external mutation commands as
documentation validation.

## CI coverage and handoff

[CI](../.github/workflows/ci.yml) runs on pull requests targeting `main` and on
pushes to `main`. It installs from the lockfile with `npm ci` on Node 22, then
runs `npm run lint`, `npm run format:check`, `npm run test`, `npm run typecheck`,
and `npm run build`. Use these checks for PR validation. Hosted branch
protection settings are outside the workflow file. CI has no browser, Storybook
interaction, automated accessibility, or coverage gate. Verify relative links
and browser behavior when the change calls for them.

Keep deterministic unit, component, and integration checks in the PR job. If
browser automation is adopted, keep a small reliable smoke suite eligible for
PR checks and put slower service-backed journeys in a separate preview,
release, or scheduled job with isolated data. The existing
[Pages deployment](../.github/workflows/deploy.yml) rebuilds the commit from
successful push CI on `main` with its configured Storybook base. Follow the
[Pages build instructions](architecture.md#reproduce-a-pages-build) for release
validation.

Before handing off:

- Review the diff for unintended changes, generated files, and unrelated user
  edits. Format only files changed by the task.
- Report commands actually run and their outcomes. Distinguish an assertion or
  compiler failure from a command that could not start because of the
  environment.
- Identify pre-existing failures separately from regressions. If a required
  check cannot run, state the limitation and the remaining verification clearly.
- Include any changes to public behavior, translations, package entry points,
  or deployment assumptions in the affected documentation and pull request.

## Coverage gaps and incremental adoption

Keep existing suites and build on them when a change exposes a gap. Monorepo-wide
opportunities include:

1. **Browser navigation and critical accessibility in built apps.**
   [CI](../.github/workflows/ci.yml) builds all workspaces, while deployed-base
   navigation and real-browser focus behavior rely on manual release checks.
   The [dialog suite](../packages/ui/src/components/PopupDialog/PopupDialog.test.tsx)
   covers focus behavior in `jsdom`. Prioritize dialog keyboard smoke checks
   and base-path reload/navigation checks if browser automation is adopted;
   keep screen reader and visual checks in manual review.
2. **Selected Storybook interaction checks if manual review leaves gaps.**
   [Storybook](../apps/storybook/.storybook/main.ts) registers the docs addon
   and renders component examples. Add `play` assertions selectively for
   complex shared controls without duplicating existing RTL coverage. Consider
   an accessibility addon only after defining review ownership.
3. **App-specific test gaps.** Track workspace-specific testing follow-ups
   (such as built-app server route checks or database test isolation) in each
   owning `apps/<app>/README.md`.

## Release checks

Check each affected built app at its deployed base and complete the
app-specific release checklist in its `apps/<app>/README.md`. Record any checks
you could not complete.

- Open each deployed app's public base URL and Storybook directly, then reload
  each. Check the browser console and network panel for missing scripts,
  styles, images, or base-path errors. Open a component story as well as the
  Storybook manager.
- Verify responsive narrow and wide layouts, theme toggling/persistence (where
  supported), and switching between every configured locale (in localized apps).
- Exercise critical interactive flows, form validation, error recovery, and
  keyboard behavior on dialogs as described in
  [Component guidelines](component-guidelines.md#interaction-and-accessibility).
- For server-backed Next.js apps, verify live backend operations, authorization
  boundaries, cleanup/revocation, and any static Pages handoff redirect URL.
- Open an unknown URL to verify the configured fallback behavior (see
  [Routing and deployment](architecture.md#routing-and-deployment)).

Use `npm run preview --workspace=<vite-workspace>` (or the root preview script)
to validate Vite production builds, `npm run start --workspace=<next-workspace>`
with required backend services for Next.js production builds, and `vercel dev`
when verifying combined Vercel service routing.
