# Testing strategy

Use the smallest test that can catch a meaningful failure. Prioritize user-visible
behavior, business invariants, and realistic failure and recovery paths. Add
regression coverage for confirmed bugs at the layer that can reproduce them.
Cover a behavior at multiple layers only when each check protects a different
boundary. See [AGENTS.md](../AGENTS.md) for required reading.

## Current tooling

These versions match the installed packages and the [lockfile](../package-lock.json).
Keep the existing Vitest setup and use the test environment of the owning workspace.

| Location                             | Setup and scope                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Portfolio, storefront, and shared UI | Vitest 5.1.0, React Testing Library 16.3.3, and jsdom 30.1.3. Tests import Vitest APIs explicitly and use Testing Library's `fireEvent` and explicit cleanup. [Portfolio config](../apps/portfolio/vite.config.js), [storefront config](../apps/storefront/vite.config.js), [UI config](../packages/ui/vitest.config.ts)                                                    |
| Sanitiser                            | Vitest 5.1.0 defaults to Node, with jsdom for workflow component tests. Workflow integration uses PGlite 0.5.15 with the repo schema and real PDF engine, substituting cloud storage transport and event delivery. [Workspace checks](../apps/sanitiser/README.md#local-development-and-checks), [workflow suite](../apps/sanitiser/src/features/workflow/workflow.test.ts) |
| Storybook                            | Storybook 10.6.6 with `@storybook/react-vite` and `@storybook/addon-docs`. The workspace builds and type-checks the shared UI stories and has no test script. [Storybook config](../apps/storybook/.storybook/main.ts), [manifest](../apps/storybook/package.json)                                                                                                          |

Storybook brings in `@testing-library/user-event` 14.6.8 and
`@testing-library/jest-dom` 6.9.1 transitively. The app and UI test workspaces
currently use `fireEvent` and Vitest assertions. If a workspace adopts direct
`user-event` imports for richer keyboard, typing, or pointer interactions,
declare the dependency there, create a `userEvent.setup()` instance per test,
and await its interactions. [Testing Library user-event](https://testing-library.com/docs/user-event/intro/)

## Unit, integration, and end-to-end coverage

| Layer                 | Choose it when                                                                                                                          | Repository example                                                                                                                                                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit                  | A pure rule, calculation, parser, or reducer can be checked with inputs and observable outputs.                                         | [Cart reducer and utility tests](../apps/storefront/src/features/cart/cartSlice.test.ts) cover stock, quantities, and pagination.                                                                                                                           |
| Component             | A component owns accessible markup, interaction, focus, or a meaningful UI state.                                                       | [Button tests](../packages/ui/src/components/Button/Button.test.tsx) check form submission and activation behavior.                                                                                                                                         |
| Integration           | A regression depends on modules working together, such as a route and its providers, a form and adapter, or a workflow and persistence. | [Shop page tests](../apps/storefront/src/routes/ShopPage/ShopPage.test.tsx) use real Redux and query providers. [Workflow tests](../apps/sanitiser/src/features/workflow/workflow.test.ts) exercise private ownership, revisions, processing, and deletion. |
| Browser end to end    | A critical journey depends on real navigation, browser behavior, or service wiring.                                                     | The [release checks](#release-checks) are the current manual coverage. CI has no automated browser suite.                                                                                                                                                   |
| Storybook interaction | A shared UI state or interaction is useful to reproduce in isolation with a documented story.                                           | [Button stories](../packages/ui/src/components/Button/Button.stories.tsx) document variants and loading. Story-based assertions are a proposed extension.                                                                                                   |

## Test organization

Colocate unit and component tests with their source. Match the module's stem.
Use `ComponentName.test.tsx` in Vite apps and shared UI, and keep the sanitiser's
kebab-case feature filenames. Use `kebab-case.test.ts` for new utility and API
modules. Existing pairs like `cartApi.ts` and `cartApi.test.ts` can keep their
names. A hook test keeps the hook's filename stem and uses `.tsx` when it
contains a JSX wrapper. Put feature integration tests beside the feature and
route integration tests beside the composed route. Test imports follow the
owning workspace's boundaries. A colocated test can import its subject directly.
Mocking an internal adapter from an owning app's route tests is an existing
exception for replacing the I/O boundary. Use public package exports to exercise
cross-workspace contracts. See [Feature structure](feature-structure.md#ui-hooks-state-and-tests),
[Coding standards](coding-standards.md#naming), and [Architecture](architecture.md#imports-and-cross-feature-communication).

This example uses the Vite naming conventions. Keep one-off fixtures beside the
test. Reuse the owning workspace's test helper directory when one exists, or
introduce `src/test/` when several suites need the same helpers. Keep future
browser specs in the owning app's `e2e/`, organized by workflow. Use `.spec.ts`
to distinguish those specs and scope each runner's discovery if browser
automation is added.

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
This storefront unit example uses the public output of the pagination helper.

```ts
// apps/storefront/src/features/cart/cartSlice.test.ts (illustrative)
import { expect, it } from 'vitest';
import { paginateProducts } from './utils/cartUtils';

it('shows the last page when the requested page exceeds the result set', () => {
  expect(paginateProducts(['Desk', 'Lamp', 'Chair'], 9, 2)).toEqual({
    page: 2,
    totalPages: 2,
    paginatedItems: ['Chair'],
  });
});
```

## Frontend validation

### Components and hooks

- Exercise interactions and assert the visible result, accessible state, or
  public callback. Cover loading, empty, error, and success when the component
  owns those states. Use roles with accessible names and use labels for form
  controls. Scope repeated controls with `within` and keep test IDs for elements
  without a stable semantic query.
- Use `getByRole` for present elements, `findByRole` or another `findBy*` query
  for asynchronous appearance, and `queryBy*` for absence. Use `waitFor` for
  asynchronous assertions without a matching query, such as a callback. Trigger
  actions outside `waitFor` so a retry cannot fire them twice. [Testing Library queries](https://testing-library.com/docs/queries/about/)
- Test hooks through a consuming component when its behavior exposes the
  contract. Use `renderHook` with a `wrapper` for reusable hooks whose inputs,
  returned behavior, or asynchronous transitions need direct coverage. Render
  with the real required providers and substitute external dependencies. Assert
  resolved outcomes and cleanup when cancellation or unmount matters. [React Testing Library API](https://testing-library.com/docs/react-testing-library/api/)

This shared UI example checks whether a user action submits the host form while
the button is busy. It uses the existing test imports and public entry point.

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
  documented response for missing or expired credentials, denied access, and
  authorized access where applicable. Cover job and persistence invariants at
  the service layer. [API design](api-design.md#testing), [Security](security.md#authentication-and-authorization)
- Render server-state features with a fresh `QueryClient` and, when used, a
  fresh Redux store. Disable query retries in fixture clients where retry
  behavior is outside the scenario. Explicit retry settings on a query take
  precedence over client defaults. Unmount consumers and clear the cache after
  the test. Assert the user-visible effect of mutations and, where the feature
  implements them, invalidation, optimistic updates, rollback, and session
  cleanup. The storefront's catalog failure maps to an empty result and its
  demo writes still update the local cart. Cover those contracts at their
  appropriate boundaries. [State management](state-management.md#testing-and-incremental-adoption), [TanStack Query testing](https://tanstack.com/query/v5/docs/framework/react/guides/testing)
- Drive forms through labeled inputs and submission controls. Verify accessible
  validation messages, valid submission, and any relevant submission failure,
  pending state, default values, or reset behavior. The portfolio's form test
  checks validation and the encoded handoff at `location.assign`. The external
  mail client is a manual integration check where applicable. [Portfolio form tests](../apps/portfolio/src/routes/HomePage/HomePage.test.tsx)

### Accessibility and browser review

Use semantic queries and check keyboard activation, tab order, visible focus,
dialog focus entry and restoration, labels, and how validation or async results
are announced. Use the existing dialog tests for DOM-level contracts and a real
browser for focus, scrolling, and layout. Check announcement behavior with
assistive technology when it changes. For visible UI changes, inspect affected
apps or stories at relevant viewports and in both supported themes. Start dev
servers in the background, wait for readiness, and stop them after review.
Report unavailable browser or assistive-technology checks. A future axe check
can flag common markup problems alongside that manual review. [Dialog tests](../packages/ui/src/components/PopupDialog/PopupDialog.test.tsx),
[Component accessibility](component-guidelines.md#interaction-and-accessibility),
[Storybook accessibility tests](https://storybook.js.org/docs/writing-tests/accessibility-testing)

### Storybook

Keep meaningful shared UI states in colocated stories. Reuse their args and
fixtures for demonstrations and add a `play` function when a story benefits
from a reproducible interaction. In Storybook 10.6, use the story's scoped
`canvas`, await its `userEvent` actions, and await assertions from
`storybook/test`. Keep app-specific UI in feature tests unless a shared
story represents a real component contract. Cover equivalent interactions in
one place unless the embedded app adds a boundary worth testing. Running
assertions as a CI job would require a configured integration such as the
Storybook Vitest addon. The current Storybook build validates that stories
bundle. [Component guidelines](component-guidelines.md#storybook-testing-and-performance),
[Storybook interaction tests](https://storybook.js.org/docs/writing-tests/interaction-testing)

## Mocking and test data

- Substitute external I/O at one boundary per test. Use an Axios spy for a
  storefront adapter test, the adapter mock for a route test, or a restored
  `fetch` stub for the sanitiser browser client. Keep collaborating code real
  when the test is checking integration. Consider MSW if repeated stubs leave
  request contracts untested or the same realistic responses need to be shared
  across several suites. [Vitest mocking](https://vitest.dev/guide/mocking)
- Use synthetic personal data and test-only credentials. Create mutable fixtures
  per test, restore spies and global stubs, and reset timers, storage, caches,
  fake services, and database rows as applicable. Reuse immutable input fixtures.
  Isolate tests that run a global scan so earlier fixtures cannot affect the
  result. Close database connections and other resources during teardown.

Portfolio Tic Tac Toe tests use injected transports to exercise room and lobby
behavior without a live connection. The adapter suite stubs Supabase channels,
and the route suite covers localized rendering and invite URLs.
[Adapter tests](../apps/portfolio/src/features/tic-tac-toe/api/supabase-realtime.test.ts), [Game hook tests](../apps/portfolio/src/features/tic-tac-toe/hooks/useTicTacToeGame.test.ts), [Route tests](../apps/portfolio/src/routes/TicTacToePage/TicTacToePage.test.tsx)

## Browser end-to-end testing

Run the manual release checks against the built app. If recurring regression
risk justifies browser automation, start with a small Playwright proof of concept
around the sanitiser's session authorization, upload, review, export, and clear
flow, or a published-base navigation check. Choose cases that exercise browser
or deployment boundaries. Keep reducer cases and component variants in their
faster suites. Use semantic locators and awaited, auto-retrying assertions. Give
each test its own browser context, session, and synthetic data in an isolated
environment. Avoid shared accounts, production data, and real third-party
dependencies that the journey can safely substitute. Use dedicated test services
where real service wiring is the behavior under test. [Playwright best practices](https://playwright.dev/docs/best-practices)

## Coverage and anti-patterns

Review missing branches against business risk, failure paths, and recent defects.
The repository has no configured coverage provider or threshold. If coverage
reports become useful, pilot a Vitest coverage provider in one workspace and
use its report to find uncovered behavior. Set a scoped threshold only when a
baseline and maintenance goal justify it. A high percentage leaves behavior
and assertion quality to be reviewed separately. [Vitest coverage](https://vitest.dev/guide/coverage)

| Fragile check                                                                       | Prefer                                                                                                                   |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Assert a private state setter, spy on React internals, or snapshot an entire route. | Assert the visible result or public contract. Reserve small snapshots for stable, intentional output.                    |
| Stub every collaborator in an integration test.                                     | Replace the remote boundary and let the feature, providers, and data mapping run.                                        |
| Sleep after a click or find a field by a CSS class and array index.                 | Query by role or label and await the resulting state. Advance a controlled clock only when time is part of the behavior. |
| Depend on a previous test's cart, session, or mock response.                        | Create fresh data and restore state after each test.                                                                     |
| Repeat the same expected result at every layer.                                     | Put the rule in the smallest capable test and reserve broad checks for the wiring they uniquely exercise.                |

## Project checks

See [README.md](../README.md#checks-and-builds) for the repository-wide check and
build commands and their coverage. Start with affected checks:

- Run `npm run test --workspace=<workspace-name>` for one workspace. Use
  `@portfolio/site`, `@portfolio/storefront`, `@portfolio/sanitiser`, or
  `@portfolio/ui`. Storybook has no test script.
- To run one test file, pass its workspace-relative path, as in
  `npm run test --workspace=@portfolio/ui -- src/components/Button/Button.test.tsx`.
- Format changed files with `npx --no-install prettier --write <changed-files>`.
- Start Storybook with `npm run dev:storybook`. See
  [README.md](../README.md#development) for the app dev servers and URLs.
- Use the sanitiser's [workspace checks](../apps/sanitiser/README.md#local-development-and-checks)
  and the [release checks](#release-checks) for manual workflow verification.
  Its typecheck generates Next.js route types and checks TypeScript files.

Run lint, tests, typecheck, and build for changes spanning apps, shared UI exports,
tooling, or deployment.

For documentation-only changes, check formatting and relative links. Application
checks are unnecessary unless the documentation changes executable examples or
configuration that needs verification.

The repository has no dedicated Markdown link-check script. For documentation
changes, inspect every relative target from the document that contains it and
confirm heading fragments against the target's rendered heading. Do not interpret
site-root application URLs such as `/portfolio/` as repository file paths.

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

The file list is a placeholder; supply the actual paths. On PowerShell hosts that
block `.ps1` launchers, use `npm.cmd` and `npx.cmd`. Check local Markdown links
relative to each document's directory and verify that heading fragments exist in
their target documents. Documentation must describe the current source and scripts;
do not mark proposed behavior as implemented.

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
PR checks and put slower service-backed journeys in a separate preview, release,
or scheduled job with isolated data. The existing [Pages deployment](../.github/workflows/deploy.yml)
rebuilds the commit from successful push CI on `main` with its own Storybook
base. Follow the [Pages build instructions](architecture.md#reproduce-a-pages-build)
for release validation.

Before handing off:

- Review the diff for unintended changes, generated files, and unrelated user
  edits. Format only files changed by the task.
- Report commands actually run and their outcomes. Distinguish an assertion or
  compiler failure from a command that could not start because of the environment.
- Identify pre-existing failures separately from regressions. If a required check
  cannot run, state the limitation and the remaining verification clearly.
- Include any changes to public behavior, translations, package entry points, or
  deployment assumptions in the affected documentation and pull request.

## Coverage gaps and incremental adoption

Keep the current suites and build on them when a change exposes a gap. The
following gaps are visible in source and CI configuration. This inventory leaves
test stability, deployed behavior, and accessibility outcomes to execution.

1. **Validate the built sanitiser and private file lifecycle.** The [workflow suite](../apps/sanitiser/src/features/workflow/workflow.test.ts)
   calls actions and handlers directly with test doubles for Storage and event
   delivery. The [preview route](../apps/sanitiser/src/app/api/v1/sessions/%5BsessionId%5D/pages/%5BpageNumber%5D/route.ts)
   and [export route](../apps/sanitiser/src/app/api/v1/sessions/%5BsessionId%5D/export/route.ts)
   still need a built-app check to verify routing, credential handling, and
   private downloads together. Start with a synthetic PDF and an isolated
   test environment. Verify an authorized export, a denied request from a
   separate test session, and session cleanup.
2. **Isolate workflow tests that scan stored sessions.** The [workflow suite](../apps/sanitiser/src/features/workflow/workflow.test.ts)
   opens one PGlite database per file. Its per-test setup resets selected
   mocks while rows and the in-memory storage map can persist across cases.
   Isolate cleanup tests with fresh fixtures or reset the relevant state.
   The shared state is confirmed. An order-dependent failure has yet to be
   established.
3. **Cover browser navigation and critical accessibility in the built UI.**
   The [CI workflow](../.github/workflows/ci.yml) builds the apps and Storybook,
   while deployed-base navigation is covered by the manual release checklist.
   The [dialog suite](../packages/ui/src/components/PopupDialog/PopupDialog.test.tsx)
   covers focus behavior in jsdom. Prioritize a storefront cart keyboard smoke
   check and Pages entry, reload, and return navigation if browser automation
   is adopted. Keep screen reader and visual checks in the manual review.
4. **Automate selected shared UI checks if manual review leaves recurring gaps.**
   The [Storybook config](../apps/storybook/.storybook/main.ts) registers the
   docs addon, and its stories provide examples without `play` assertions.
   Start with one complex control and avoid duplicating its existing RTL
   assertions. Consider an accessibility addon only after defining which
   stories should be checked and who will review the findings.

Open decisions include the browser runner and supported browser matrix, the
isolated Storage and Inngest environment for sanitiser smoke checks, and the
value of a Storybook or coverage gate. Adopt each increment only when it covers
a concrete risk. Legacy filename pairs and the sanitiser's Next.js naming
conventions can stay in place.

## Release checks

Check the built site at its deployed base. Record any checks you could not complete.

- Open `/portfolio/`, `/portfolio/storefront/`, `/portfolio/storybook/`, and
  `/portfolio/sanitiser/` directly and reload each. Check the browser console and
  network panel for missing scripts, styles, images, or base-path errors. Open a
  component story as well as the Storybook manager.
- Follow the storefront's home link back to `/portfolio/`. Open the résumé and
  verify portfolio images and contact links. Keep inactive portfolio sections hidden
  during these checks.
- Switch English/Filipino in the portfolio and storefront. Verify the portfolio theme toggle and
  persisted preference, and inspect narrow and wide layouts.
- Open and reload `/portfolio/tic-tac-toe`. In a build with Supabase Realtime
  configured, use two browser contexts to check public room discovery, invite
  joins, move and profile updates, and reconnect on reload. In an unconfigured
  build, verify the game shows its configuration message.
- Load the catalog, filter and paginate, add items up to stock limits, change
  quantities, remove items, and clear the cart. Check dialog keyboard behavior
  described in [Component guidelines](component-guidelines.md#interaction-and-accessibility).
- Check the documented network fallbacks with controlled request failures. A
  failed catalog request resolves to an empty catalog; failed add/clear requests
  still update the local cart. See [Storefront state](state-management.md#storefront).
- In the sanitiser runtime, complete both modes, use the built-in sample, review
  page previews, edit and exclude findings, rescan, approve, and download the PDF
  and JSON plan. Confirm clear-session removes stored files and check the published
  handoff URL. Review the OCR and detector limitations before sharing.
- Open an unknown URL and verify the portfolio fallback. Unbuilt nested storefront
  or Storybook URLs are subject to the [site-level fallback](architecture.md#routing-and-deployment).

The Vite preview servers validate their own app builds. Run the sanitiser with its
configured Supabase and Inngest services. Production cross-app links stay on the
same origin. To check the combined artifact locally, serve the staged files in
a `portfolio/` folder beneath the static host's document root and configure
the site's custom 404 behavior.
