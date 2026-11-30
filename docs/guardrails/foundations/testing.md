# React Testing Guardrails

## Scope and ownership

Testing owns preventive code-level defaults for React unit, component/integration, and browser end-to-end checks (**Vitest**, **React Testing Library**, `@testing-library/user-event`, **MSW**, and **Playwright**) while honoring the target repository's established runners, package manager, and test fixtures: test layer selection, accessible queries, realistic user interactions, network/I/O boundary mocking, per-test isolation, and anti-flakiness discipline.

Non-overlapping rules live in sibling docs and skills: [Verify behavior](../../../RULES.md#verify-behavior) owns overall verification selection and the testing catalog; [React Web Testing](../../../.agents/skills/react-web-testing/SKILL.md) owns critical browser journey design, regression reproduction workflows, and **Grafana k6** stress/load testing; [Architecture](architecture.md) owns colocated `*.test.ts(x)` placement and naming; [Accessibility](accessibility.md) owns WCAG 2.2 AA rules and `@axe-core/playwright` scans; and [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md) covers store factories and cache resets if dedicated store/query layers are introduced.

## Guardrails

### Do

- **Test user-visible behavior at the narrowest reliable layer:** use unit tests for pure helpers, Zod schemas, and reducers; component/integration tests for loading, empty, error, and retry states; and Playwright end-to-end specs for critical journeys across router, auth, and persistence boundaries.
- **Query by accessible role, label, or visible text first:** prefer `getByRole`, `getByLabelText`, `findByRole`, and Playwright `getByRole` / `getByLabel` locators so tests verify accessible semantics alongside behavior; reserve `getByTestId` for elements without meaningful roles or labels.
- **Simulate real user interactions with `userEvent.setup()`:** `await` `user.click(...)`, `user.type(...)`, and `user.keyboard(...)` instead of low-level `fireEvent` so focus, key, and pointer sequences match real browser behavior.
- **Wait declaratively for async state transitions:** use `findBy*` queries or side-effect-free single-assertion `waitFor` blocks in Testing Library, and Playwright web-first retrying assertions (`await expect(locator).toBeVisible()`) instead of fixed delays.
- **Mock only at external I/O boundaries:** intercept HTTP calls with **MSW** (`server.listen({ onUnhandledRequest: 'error' })` in setup, `http.*` handlers, and `server.resetHandlers()` in `afterEach`) or stub third-party SDK boundaries so components, query caches, Axios clients, and Zod schemas execute real integration paths.
- **Isolate mutable state, caches, timers, and browser contexts per test:** create a fresh `QueryClient` (`retry: false`) and fresh store instance per render, use `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })` when combining Testing Library interactions with fake timers, restore fake timers (`vi.useRealTimers()`) and spies (`vi.restoreAllMocks()`) after each test, and isolate Playwright browser contexts, `storageState`, `localStorage`/`sessionStorage`, and worker data ([React Web Testing](../../../.agents/skills/react-web-testing/SKILL.md#browser-end-to-end)).
- **Diagnose flakes instead of masking them:** keep Playwright traces enabled on first retry (`trace: 'on-first-retry'`), assert observable UI readiness rather than network races, and inspect and fix root causes whenever a test fails intermittently.

### Don't

- **Never assert internal implementation details:** avoid testing private state, internal hook call counts, generated CSS class names, or brittle full-DOM snapshots.
- **Never use arbitrary sleeps or non-retrying checks:** forbid `setTimeout` delays, `page.waitForTimeout(...)`, or non-retrying boolean snapshots like `expect(await locator.isVisible()).toBe(true)`.
- **Never mock internal React hooks, child components, or your own [Zod](../framework-agnostic/zod.md) / query / store wrappers** when an HTTP or storage boundary mock can exercise the real integration.
- **Never share mutable `QueryClient` instances, module-level stores, MSW handler overrides, fake timers, or seeded records across tests**, or write tests that depend on execution order.
- **Never wrap Testing Library `render` or `userEvent` calls in redundant `act()`, run mutations/side effects inside `waitFor()`, or hide failures** via `.skip`, loosened assertions, or unconditional retry inflation.
- **Never rely on fragile DOM structure queries:** avoid `container.querySelector`, CSS class selectors, or long XPath expressions when accessible locators exist.

## Minimal patterns

### Isolated component integration test (Vitest + Testing Library + MSW)

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';
import { server } from '@/test/msw-server';
import { InvoiceList } from './InvoiceList';

function renderWithQueryClient() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <InvoiceList />
    </QueryClientProvider>,
  );
}

describe('InvoiceList', () => {
  afterEach(() => {
    server.resetHandlers();
  });

  it('shows an error alert on failure and recovers on retry', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(
        '/api/invoices',
        () => HttpResponse.json({ message: 'Unavailable' }, { status: 503 }),
        {
          once: true,
        },
      ),
    );

    renderWithQueryClient();

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not load invoices/i);

    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByRole('heading', { name: /invoices/i })).toBeInTheDocument();
  });
});
```

### Flake-free Playwright E2E journey with role locators and reload verification

```ts
import { expect, test } from '@playwright/test';

test('creates an invoice and preserves it across reload', async ({ page }) => {
  await page.goto('/invoices');

  await page.getByRole('button', { name: 'New invoice' }).click();
  await page.getByLabel('Customer name').fill('Northwind Logistics');
  await page.getByRole('button', { name: 'Create invoice' }).click();

  await expect(page.getByRole('status')).toContainText('Invoice created');
  await expect(page.getByRole('cell', { name: 'Northwind Logistics' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('cell', { name: 'Northwind Logistics' })).toBeVisible();
});
```

## Verification and references

- Exercise targeted specs directly (`vitest run <file>`, `playwright test <spec>`), inspect Playwright traces on any retried failure, and follow [Verify behavior](../../../RULES.md#verify-behavior) for broader suite escalation and flake reporting.
- Skill and sibling references: [React Web Testing](../../../.agents/skills/react-web-testing/SKILL.md), [Verify behavior](../../../RULES.md#verify-behavior), [Architecture](architecture.md), [Accessibility](accessibility.md), [Error Handling](error-handling.md), [Routing & URL State](routing-and-url-state.md), [Security](security.md), [React](../react-libraries/react.md), [React Hook Form](../react-libraries/react-hook-form.md), [Zod](../framework-agnostic/zod.md), [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md).
- Maintainer docs: [Vitest](https://vitest.dev/guide/), [Testing Library Query Priority](https://testing-library.com/docs/queries/about/#priority), [Testing Library `user-event`](https://testing-library.com/docs/user-event/intro), [Mock Service Worker (MSW)](https://mswjs.io/docs/), [Playwright Best Practices](https://playwright.dev/docs/best-practices).
