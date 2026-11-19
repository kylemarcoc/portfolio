# State management

Keep one authoritative owner for each piece of state. Start with the closest
consumer and use the simplest solution established in that workspace. Move
state outward only when its consumers or lifetime require it. These conventions
apply to new and substantially changed code. The app sections describe current
behavior and the final section identifies migration candidates.

## Choosing a state owner

| State            | Where it belongs                                                                                           | Example                                        |
| ---------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Local UI         | `useState` in the component or closest common parent                                                       | Dialog visibility                              |
| Complex local UI | `useReducer` when several events change related values together                                            | Multi-step UI with transition rules            |
| Shared client    | Context for a shared subtree concern, Redux Toolkit for client state that spans distant consumers          | Portfolio theme, storefront cart lines         |
| Server           | TanStack Query for cached client reads in storefront, server-owned records and Server Actions in sanitiser | Catalog data, persisted session and job status |
| Form             | React Hook Form where adopted, with validation suited to the inputs                                        | Portfolio contact form                         |
| URL              | Search parameters managed through the owning app's router                                                  | Shareable search, filters, sorting, page       |
| Derived          | Calculate from the authoritative inputs during render or in a selector                                     | Filtered products, cart totals                 |

## Local and shared client state

- Use `useState` for independent values. Use `useReducer` when related updates
  have transition rules worth testing together. Lift state to the closest common
  parent when multiple components need the same value or update.
- Use Context for concerns shared by a subtree, such as theme. Scope providers
  to their consumers and keep provided values stable when their contents have
  not changed. Consider a global store when distant consumers coordinate writes
  or client state needs to survive unrelated route transitions.
- Storefront uses Redux Toolkit and React Redux. Keep store setup and app-wide
  providers in `app/`. Colocate slices, actions, and selectors with their feature.
  Add a state folder only when several related modules benefit from one. Expose
  supported actions or selectors through the feature's public API. Keep app-store
  types and wiring at the composition layer and pass features typed data and
  callbacks when they need app-owned state. See
  [Architecture](architecture.md#imports-and-cross-feature-communication) and
  [Feature structure](feature-structure.md#boundaries-and-public-apis).
- Give actions descriptive names and typed, serializable payloads. Reducers
  compute the next state from their inputs. Put network calls and other side
  effects in the owning hook or integration. See the
  [Redux style guide](https://redux.js.org/style-guide/).
- Zustand is absent from the repository's dependencies and app code. Prefer
  React or the existing Redux Toolkit store. Consider Zustand only for a
  concrete requirement those options cannot meet, with clear store ownership,
  typed actions, focused selectors, and reset behavior.

## Server state

Use TanStack Query for storefront server state. RTK Query comes with Redux
Toolkit and has no app integration here. Keep one cache for each remote
resource. The sanitiser uses Server Actions, HTTP routes, and workflow polling.
See [API design](api-design.md) for transport and error contracts.

- Keep remote responses in the query cache. Avoid copying them into Redux,
  Context, or component state as a second source of truth. An editable form or
  workflow draft can start from a server snapshot. Track the record identity and,
  when relevant, its revision. Preserve unsaved edits on background refresh and
  reset or reconcile on record change, discard, or successful save.
- Use serializable array keys grouped by feature and resource, followed by
  normalized inputs that change the result. Include relevant filters, sorting,
  page or cursor when applicable, and a nonsecret account identifier for
  account-scoped data. Keep shared key definitions with the query when mutations
  need them. Give list and detail results distinct keys.
- Set `staleTime` for how long results are fresh and `gcTime` for how long
  an inactive query stays in memory. TanStack Query v5 defaults to immediately
  stale data and five minutes of inactive cache retention in the browser.
  Tune per query based on freshness, revisit frequency, and memory needs.
  Change app-wide defaults when a shared requirement warrants it. See
  [TanStack Query defaults](https://tanstack.com/query/v5/docs/framework/react/guides/important-defaults).
- Gate dependent or conditional requests with `enabled` or `skipToken` until
  prerequisites exist. Distinguish waiting for input from an active first fetch.
  Key numbered pages by page number. For cursor-based append, use
  `useInfiniteQuery` and its page parameters. Keep previous data during page
  transitions only within the same data scope and account for placeholder data
  before enabling actions on it. See
  [conditional queries](https://tanstack.com/query/v5/docs/framework/react/guides/disabling-queries)
  and [pagination](https://tanstack.com/query/v5/docs/framework/react/guides/paginated-queries).
- Keep writes in mutation hooks. On success, update an exact cache entry if
  the response is authoritative and invalidate affected lists or details that
  need refetching. Show pending and failed states, preserve input on failure,
  and retry writes only when their semantics allow it. For optimistic cache
  changes, cancel overlapping fetches, capture the previous data, roll back a
  failed write without undoing unrelated updates, and reconcile with the server.
  See [optimistic updates](https://tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates).

This example uses a feature adapter and waits for a category before loading a
page. The adapter receives the cancellation signal.

```ts
import { skipToken, useQuery } from '@tanstack/react-query';

type ProductPage = { productIds: string[]; hasMore: boolean };
type LoadProductPage = (
  category: string,
  page: number,
  signal: AbortSignal,
) => Promise<ProductPage>;

export function useProductPage(
  category: string | undefined,
  page: number,
  loadPage: LoadProductPage,
) {
  return useQuery({
    queryKey: ['catalog', 'products', 'list', { category, page }],
    queryFn: category === undefined ? skipToken : ({ signal }) => loadPage(category, page, signal),
  });
}
```

## Form state

Use React Hook Form in the portfolio. Keep field values, errors, and submission
status with the form. Use field rules for simple inputs and an existing schema
validator when a shared contract or cross-field validation warrants it. The
sanitiser uses Zod for Server Action inputs and its workflow hook for drafts.
Validate again on the server for persisted writes.

Provide typed `defaultValues`. Reset on deliberate discard or record change,
and reset to the confirmed values after a successful save when the form remains
open. Protect dirty input from background refresh. Use `isSubmitting` with an
awaited handler to prevent duplicate submissions and map server errors back to
the form. Preserve values on failure. Persist only an explicitly required draft.
See [React Hook Form reset](https://react-hook-form.com/docs/useform/reset) and
[Component guidelines](component-guidelines.md#interaction-and-accessibility).

## URL state

Use the URL for search, filters, sorting, and pagination when users should be
able to share, reload, or revisit a view. Validate parameters at the route,
provide defaults, and pass typed values to the feature. Update related
parameters together, such as resetting the page on a filter change. Preserve
unrelated parameters. Use replace for transient edits and push for navigation
steps users should revisit with Back. An unsubmitted search draft can stay
local. Avoid mirroring committed URL values in a global store.

Use React Router's `useSearchParams` in Vite. In Next.js, read page
`searchParams` on the server or `useSearchParams` from `next/navigation` in a
Client Component and update through navigation. See
[React Router search parameters](https://reactrouter.com/7.18.5/api/hooks/useSearchParams)
and [Next.js search parameters](https://nextjs.org/docs/app/api-reference/functions/use-search-params).

```ts
import { useSearchParams } from 'react-router-dom';

type CatalogFilter = 'all' | 'available' | 'unavailable';

export function useCatalogFilter() {
  const [params, setParams] = useSearchParams();
  const value = params.get('filter');
  const filter: CatalogFilter = value === 'available' || value === 'unavailable' ? value : 'all';

  function setFilter(nextFilter: CatalogFilter) {
    const nextParams = new URLSearchParams(params);
    if (nextFilter === 'all') nextParams.delete('filter');
    else nextParams.set('filter', nextFilter);
    nextParams.delete('page');
    setParams(nextParams);
  }

  return { filter, setFilter };
}
```

## Subscriptions and performance

Subscribe to the smallest useful value with a focused Redux selector or a query
`select` when a consumer needs only part of a response. Avoid selectors that
return fresh objects on every update. Keep fast-changing values out of broad
providers. Derive values from current inputs and skip effects that write those
values back into state. Profile before adding memoization or splitting
providers. See [Performance](performance.md#rendering-and-assets).

## Persistence and session boundaries

Persist only values with a clear reload or cross-session need, such as the
portfolio's theme. Validate saved values and fall back when storage is
unavailable. Keep credentials and sensitive data out of Web Storage and URLs.
Treat frontend authentication state as UI input and enforce authorization on
the server. See [Security](security.md#authentication-and-authorization).

For future authenticated features, define what resets on logout or account
switch. Stop old-session polling and fetches, remove user-scoped cached data,
reset user-owned store state and drafts, and ignore late results from the old
session, including mutation results. Partition private cache keys by account
or session scope without including credentials. Global nonprivate preferences
may survive the reset.

## Portfolio

The [theme provider](../apps/portfolio/src/app/providers/ThemeProvider.tsx) follows
the system color scheme until the user chooses a theme. The manual choice is
saved in local storage when available. If storage is unavailable, the toggle
still works for the current session. The provider updates `data-ui-theme`, the
`dark` class, and the browser theme color on the document.

The portfolio and storefront use separate i18next instances. Locale resources
and providers in each app are the source of truth for translated UI. The
portfolio saves the selected language when storage is available and defaults to
English. The shared app layout provides theme and language controls on every
registered route. See [Feature structure](feature-structure.md#vite-apps) for
locale files.

The [contact form](../apps/portfolio/src/routes/HomePage/ContactSection.tsx)
uses React Hook Form with field rules and opens a prefilled email in the user's
mail client.

The [Tic Tac Toe game hook](../apps/portfolio/src/features/tic-tac-toe/hooks/useTicTacToeGame.ts)
uses a reducer for game and room state and effects for Realtime subscriptions
and browser storage. Player preferences use local storage. The active room,
board, and match history are saved in tab-scoped session storage so the player
can reconnect after a reload. Leaving clears the room session.

The [game page](../apps/portfolio/src/routes/TicTacToePage/TicTacToePage.tsx)
passes the URL's `room` parameter to the feature. An invite stages a room for
explicit join confirmation. A matching saved room session can resume on
reload. When the feature sets or clears the room code, the route replaces
the URL while preserving other search parameters.

## Storefront

- TanStack Query owns remote catalog data and mutation requests. The catalog
  query treats results as fresh for 60 seconds. A catalog request failure is
  handled by the [API adapter](api-design.md#storefront) and displays the empty
  catalog on initial load. The storefront provider retries thrown query
  failures once and disables refetch on window focus.
- Redux Toolkit owns the visible cart lines. `ShopPage` passes catalog stock limits
  explicitly through `useCartWorkflow` when dispatching cart additions and
  quantity updates. Missing or sold-out products cannot be added. Quantities are
  capped by available stock, and a quantity update that leaves no stock removes
  the line.
- The shop page holds the filter, page, and cart dialog state locally, while
  [useCartWorkflow](../apps/storefront/src/features/cart/hooks/useCartWorkflow.ts)
  holds pending quantity selections and coordinates cart totals and mutations. It
  derives product lists and totals from the current filter, catalog, and cart. A
  filter change returns pagination to the first page.
- The cart resets on reload. Failed add and clear requests still update the
  local cart, and add displays the success toast. Checkout, payments, and
  persistent carts are outside the demo workflow.

See the [shop page](../apps/storefront/src/routes/ShopPage/ShopPage.tsx) and
[cart reducer](../apps/storefront/src/features/cart/cartSlice.ts).

## Sanitiser

The [workflow reducer](../apps/sanitiser/src/features/workflow/workflow-reducer.ts)
owns interactive transitions and editable replacement drafts. The
[workflow hook](../apps/sanitiser/src/features/workflow/hooks/use-sanitiser-workflow.ts)
dispatches those transitions and coordinates requests and polling. The
[page preview hook](../apps/sanitiser/src/features/workflow/hooks/use-page-preview.ts)
tracks the active page and preview revision, cancels obsolete reads, and
revokes object URLs on cleanup. Keep both modes, the built-in sample document,
finding search and filters, selected and excluded findings, rescan retention,
and explicit approval before export.
Cancel obsolete polling and ignore stale results when a workflow is reset.

PostgreSQL owns session, review, and job state. Transitions lock the session row
and check the current document and review revision. Completed analysis polls
reload the session revision so the UI can review the version that just finished.
See [API design](api-design.md#sanitiser) for jobs and
[Security](security.md#sanitiser-session-and-file-ownership) for session lifetime.

## Testing and incremental adoption

Colocate tests with the state owner. Unit-test reducers, transitions, selectors,
and parameter parsing with representative edge cases. Integration-test observable
UI with fresh stores and query clients per test. Cover query and mutation
failures, optimistic rollback where used, form resets, URL reload and Back, and
session cleanup when those paths change. See [Testing strategy](testing-strategy.md).

Keep working stores and flows in place and migrate during focused changes.
Preserve current demo behavior until its contract changes.

- **Failure and cache policy.** The adapter converts failures to empty results,
  bypassing Query's retry and error state. Keep this demo fallback until the
  product calls for distinct empty and error states. Review the provider's shared
  retry and focus settings before adding queries with different needs. See the
  [adapter](../apps/storefront/src/features/cart/api/cartApi.ts) and
  [query provider](../apps/storefront/src/app/providers/AppProviders.tsx).
- **Navigation and account scope.** Move storefront filters and page to the URL
  if shareable views are required. Implement cache scoping and reset behavior
  when an app adds accounts with logout or switching. Preserve the sanitiser's
  existing in-memory session handling.
