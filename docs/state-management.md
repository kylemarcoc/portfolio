# State management

Keep one authoritative owner for each piece of state. Treat these guidelines as
**recommended defaults, not mandatory architectural rules**. Start with the
simplest effective solution closest to the consumer, prefer dependencies and
patterns already installed in the owning workspace, and move state outward only
when consumer distance, lifetime, persistence, performance, or maintainability
requires it.

- **Separate state categories.** Keep server state, local UI state, shared
  client state, form state, and URL state in distinct owners instead of merging
  them into one global store.
- **Avoid duplicated sources of truth.** Compute derived values during render
  or in focused selectors. Avoid syncing TanStack Query data into Zustand,
  Redux, Context, or effects.
- **Scope state to its feature.** Keep feature state inside the owning feature
  unless cross-feature sharing is genuinely required.
- **Keep working code in place.** Apply these defaults to new and substantially
  changed code. Do not migrate working implementations solely to match this
  guide.

> **Installed vs. optional dependencies.** Inspect the target workspace's
> `package.json` and the root [package-lock.json](../package-lock.json) before
> choosing a library. React 19 primitives (`useState`, `useReducer`, Context)
> are available everywhere; optional packages such as `@tanstack/react-query`,
> `zustand`, `react-hook-form`, `zod`, `@hookform/resolvers`, or
> `@reduxjs/toolkit` should be added to the owning workspace only when a
> concrete requirement justifies them.

## Choosing a state owner

| Approach                                             | Best fit                                                                                           | Avoid for / guardrails                                                                            | Recommended placement                                                     |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Derived value                                        | Totals, filtered lists, and flags computed from authoritative state or props                       | Storing redundant copies in state or syncing via `useEffect`                                      | Inline during render, pure helper, or selector                            |
| `useState`                                           | Simple component-local UI state: toggles, inputs, disclosures, modals                              | Multi-step state machines or interdependent transitions                                           | Owning component or closest common parent                                 |
| `useReducer`                                         | Complex local or feature-scoped state with multiple actions, transitions, or business rules        | Remote API caching or trivial single-boolean toggles                                              | Feature hook or colocated `*-reducer.ts` module                           |
| React 19 Actions (`useActionState`, `useOptimistic`) | Async form submissions, Server Actions, and local mutation or optimistic pending state             | Caching remote reads (use TanStack Query) or complex multi-field validation (use React Hook Form) | Owning form component or feature hook                                     |
| React Context                                        | Dependency injection and relatively stable subtree values (theme, locale, scoped `useReducer`)     | High-frequency client updates or acting as a server-state cache                                   | `app/providers/` (app-wide) or `features/<feature>/` (subtree)            |
| Zustand                                              | Shared client state across distant components or features when props and Context become cumbersome | Duplicating server responses, committed URL params, or local-only UI state                        | `features/<feature>/store/` by default; `shared/store/` if cross-feature  |
| TanStack Query v5                                    | Default for client-side server state: fetching, caching, mutations, pagination, invalidation       | Pure UI toggles or duplicating cached data in Zustand or Redux                                    | `features/<feature>/api/` + `features/<feature>/hooks/`; `app/providers/` |
| React Hook Form + Zod                                | Complex forms, multi-field validation, schema contracts, dirty/submitting state                    | Simple one-field controls where plain React state suffices; never skip server validation          | Owning route or `features/<feature>/components/` + `schemas/`             |
| URL search parameters                                | Shareable, bookmarkable state: search queries, filters, sorting, pagination, invite codes          | Sensitive data, secrets, or unsubmitted keystroke drafts                                          | Route boundary (`useSearchParams` or Next.js page `searchParams`)         |
| Redux Toolkit & RTK Query                            | Retain where existing architecture or complex global state justifies it; RTK Query for Redux apps  | Introducing by default, overlapping with Zustand, or caching the same data in TanStack & RTK      | Feature slices (`features/<feature>/`); root store wiring in `app/store/` |

## Local and shared client state

- **`useState` first.** Use `useState` for simple, independent component-local
  UI state such as toggles, controlled inputs, and modal open flags. Lift state
  to the closest common parent when sibling components share a value.
- **`useReducer` for complex transitions.** Prefer `useReducer` when local or
  feature-scoped state involves multiple actions, interdependent fields,
  invariants, or transition rules worth unit-testing in isolation. Keep
  reducers pure and deterministic, use typed discriminated actions, and put
  network or storage side effects in the owning hook or adapter.
- **React Context for dependency injection and stable subtree values.** Use
  Context for low-frequency shared concerns such as theme (`ThemeProvider`),
  localization, or injecting test/runtime adapters. Combine Context with
  `useReducer` when several descendants in a feature subtree need shared state
  and dispatch without prop drilling. Scope providers closely to their
  consumers and memoize provided values so unrelated updates do not re-render
  the subtree.
- **Zustand only when justified.** Introduce **Zustand** when client state must
  be shared across distant components or features, or survive route
  transitions, and props or Context would be unnecessarily cumbersome. Add
  `zustand` to the owning workspace only when adopting it. Give actions
  descriptive names and typed inputs, keep transitions pure, and include an
  explicit `reset` action for session cleanup and test teardown. See the
  [Zustand TypeScript guide](https://zustand.docs.pmnd.rs/guides/typescript).
- **Redux Toolkit (retain when justified, do not introduce by default).** Do
  not add `@reduxjs/toolkit` to workspaces that do not already require it.
  Retain Redux Toolkit where an existing architecture or genuinely complex
  global state workflow justifies its structured slices, middleware, and
  DevTools. When retained, avoid overlapping responsibilities with Zustand for
  the same client domain and never duplicate cached server data from TanStack
  Query into Redux slices.

### Local UI state (`useState`)

Keep ephemeral modal or disclosure state with the component that renders it and
derive secondary flags during render:

```tsx
import { useState } from 'react';
import { Button } from '@portfolio/ui';

export function ClearSessionControl({ onConfirm }: { onConfirm: () => Promise<void> }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleConfirm() {
    setSubmitting(true);
    try {
      await onConfirm();
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <Button onClick={() => setConfirmOpen(true)}>Clear session</Button>
      {confirmOpen && (
        <Button loading={submitting} onClick={handleConfirm}>
          Confirm clear
        </Button>
      )}
    </div>
  );
}
```

### Complex feature state (`useReducer`)

Use a pure reducer with discriminated actions when multiple events update
related fields together. Pair the reducer with a scoped Context provider if
deeply nested feature children need state and `dispatch`:

```ts
export type SelectionState = {
  selectedIds: readonly string[];
  filter: 'all' | 'flagged';
};

export type SelectionAction =
  | { type: 'toggle_item'; id: string }
  | { type: 'filter_changed'; filter: SelectionState['filter'] }
  | { type: 'reset' };

export const initialSelectionState: SelectionState = {
  selectedIds: [],
  filter: 'all',
};

export function selectionReducer(state: SelectionState, action: SelectionAction): SelectionState {
  switch (action.type) {
    case 'toggle_item': {
      const exists = state.selectedIds.includes(action.id);
      return {
        ...state,
        selectedIds: exists
          ? state.selectedIds.filter((id) => id !== action.id)
          : [...state.selectedIds, action.id],
      };
    }
    case 'filter_changed':
      return { ...state, filter: action.filter };
    case 'reset':
      return initialSelectionState;
  }
}
```

### Async actions and optimistic updates (React 19)

For straightforward form submissions, Next.js Server Actions, and local async
mutations that do not require React Hook Form or a TanStack Query cache, prefer
React 19 Actions (`useActionState`, `useFormStatus` for nested submit controls,
or async `startTransition`) over hand-rolled `isSubmitting` and
`try/catch/finally` state machines. Pair `useOptimistic` with an Action or
`startTransition` when immediate UI feedback helps and the optimistic value
should reconcile or roll back automatically once the transition settles. Keep
working implementations in place and continue using React Hook Form for complex
multi-field client forms. See
[`useActionState`](https://react.dev/reference/react/useActionState) and
[`useOptimistic`](https://react.dev/reference/react/useOptimistic).

```tsx
import { useActionState } from 'react';
import { Button } from '@portfolio/ui';

type SaveResult = { error: string | null };

export function RenameControl({ onSave }: { onSave: (name: string) => Promise<SaveResult> }) {
  const [result, submitAction, isPending] = useActionState<SaveResult, FormData>(
    async (_previous, formData) => {
      const name = String(formData.get('name') ?? '').trim();
      if (!name) return { error: 'Enter a name.' };
      return onSave(name);
    },
    { error: null },
  );

  return (
    <form action={submitAction}>
      <input name="name" aria-invalid={Boolean(result.error)} />
      <Button type="submit" loading={isPending}>
        Save
      </Button>
      {result.error && <p role="alert">{result.error}</p>}
    </form>
  );
}
```

### Shared client state and Zustand store placement

Follow the repository's `.oxlintrc.json` module boundaries when placing a
Zustand store:

| Ownership scope                                     | Recommended location                                                                           | Public access rule                                                                       |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Feature-owned client state (default)                | `src/features/<feature>/store/` (`useFiltersStore.ts` in Vite; `use-filters-store.ts` in Next) | Export focused selector hooks and supported actions via `features/<feature>/index.ts`    |
| Genuinely cross-feature, feature-independent client | `src/shared/store/`                                                                            | Features may import `shared/`; keep `shared/` independent of `features/`, `app/`, routes |
| Composition-root store setup (for example, Redux)   | `src/app/store/`                                                                               | Wired in `app/` or `routes/` and passed to features via providers, props, or callbacks   |

Because `.oxlintrc.json` forbids `src/features/`, `src/lib/`, and `src/server/`
from importing `src/app/` or `src/routes/`, never place a Zustand store that
features import directly inside `src/app/store/`. See
[Architecture](architecture.md#imports-and-cross-feature-communication) and
[Feature structure](feature-structure.md#boundaries-and-public-apis).

This example defines a typed feature-owned Zustand store with focused selector
hooks and an explicit `reset` action:

```ts
import { create } from 'zustand';

type WorkspaceUiState = {
  selectedPanel: 'details' | 'history';
  sidebarOpen: boolean;
  setSelectedPanel: (panel: 'details' | 'history') => void;
  toggleSidebar: () => void;
  reset: () => void;
};

const initialState = {
  selectedPanel: 'details' as const,
  sidebarOpen: false,
};

export const useWorkspaceUiStore = create<WorkspaceUiState>()((set) => ({
  ...initialState,
  setSelectedPanel: (selectedPanel) => set({ selectedPanel }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  reset: () => set(initialState),
}));

export const useSidebarOpen = () => useWorkspaceUiStore((state) => state.sidebarOpen);
export const useSelectedPanel = () => useWorkspaceUiStore((state) => state.selectedPanel);
```

## Server state

Prefer **TanStack Query v5** as the default for cached client-side server
state, API fetching, mutations, pagination, and cache invalidation. Add
`@tanstack/react-query` to the owning workspace only when adopting it; apps
whose server interactions are uncached Server Actions, polling loops, or
realtime channels can keep those patterns when they fit the workflow. Keep one
authoritative cache for each remote resource. See [API design](api-design.md)
for transport and error contracts.

In Redux-centric applications that already retain Redux Toolkit, **RTK Query**
is a valid alternative to TanStack Query. Do not manage the same server
resource in both TanStack Query and RTK Query without a deliberate
architectural reason.

- **Keep server data in the query cache.** Avoid copying or syncing TanStack
  Query responses into Zustand, Redux Toolkit, Context, or component state as a
  second source of truth. An editable form or workflow draft can start from a
  server snapshot. Track the record identity and, when relevant, its revision.
  Preserve unsaved edits on background refresh and reset or reconcile on record
  change, discard, or successful save.
- **Place server modules with their feature.** Put plain transport operations
  and shared query keys in `features/<feature>/api/`, query and mutation hooks
  in `features/<feature>/hooks/`, and workspace-wide `QueryClientProvider`
  setup in `app/providers/`.
- **Use serializable, normalized query keys.** Group keys by feature and
  resource, followed by normalized inputs that affect the result (filters,
  sorting, page or cursor, and a nonsecret account identifier for private
  data). Keep shared key definitions beside the API or hooks when mutations
  need them. Give list, detail, and infinite results distinct keys.
- **Tune freshness and retention per query.** Set `staleTime` for how long
  results stay fresh and `gcTime` for inactive cache retention. TanStack Query
  v5 defaults to immediately stale data and five minutes of inactive cache
  retention in the browser. Configure shared `QueryClient` defaults in
  `app/providers/` only when a workspace-wide requirement warrants it. See
  [TanStack Query defaults](https://tanstack.com/query/v5/docs/framework/react/guides/important-defaults).
- **Gate conditional reads and paginate explicitly.** Use `enabled` or
  `skipToken` until prerequisites exist. Distinguish waiting for input from an
  active first fetch. Key numbered pages by page number. For cursor-based
  append, use `useInfiniteQuery` and its page parameters. Keep previous data
  during page transitions only within the same data scope and account for
  placeholder data before enabling actions on it. See
  [conditional queries](https://tanstack.com/query/v5/docs/framework/react/guides/disabling-queries)
  and [pagination](https://tanstack.com/query/v5/docs/framework/react/guides/paginated-queries).
- **Keep writes in `useMutation` hooks.** On success, update an exact cache
  entry with `setQueryData` if the response is authoritative and invalidate
  affected lists or details that need refetching. Show pending and failed
  states, preserve input on failure, and retry writes only when their semantics
  allow it. For optimistic cache changes, cancel overlapping fetches, capture
  the previous data, roll back a failed write without undoing unrelated
  updates, and reconcile with the server. See
  [optimistic updates](https://tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates).

This example uses a feature adapter and waits for a role filter before loading
a page. The adapter receives TanStack Query's cancellation signal:

```ts
import { skipToken, useQuery } from '@tanstack/react-query';

type UserPage = { userIds: string[]; hasMore: boolean };
type LoadUserPage = (role: string, page: number, signal: AbortSignal) => Promise<UserPage>;

export function useUserPage(role: string | undefined, page: number, loadPage: LoadUserPage) {
  return useQuery({
    queryKey: ['users', 'list', { role, page }],
    queryFn: role === undefined ? skipToken : ({ signal }) => loadPage(role, page, signal),
  });
}
```

## Form state

Prefer **React Hook Form + Zod** for complex forms, cross-field validation,
schema-backed contracts, and form-specific state (`dirtyFields`, `errors`,
`isSubmitting`). Keep simple forms lightweight: small forms can use inline
React Hook Form field rules, and single controlled inputs can stay on
`useState`. Install `zod`, `react-hook-form`, and `@hookform/resolvers` in the
owning workspace only when a complex form justifies pairing them. Always
validate again on the server for persisted writes.

Provide typed `defaultValues`. With React Hook Form, prefer uncontrolled field
registration (`register`) by default to minimize keystroke re-renders, use
`Controller` or `useController` only for controlled custom inputs that do not
expose a native ref, and prefer scoped `useWatch({ control, name })` over
top-level `watch()` so live-dependent UI re-renders only the subscribing
component. Reset on deliberate discard or record change, and reset to the
confirmed values after a successful save when the form remains open. Protect
dirty input from background refresh. Use `handleSubmit` and `isSubmitting` with
an awaited handler to prevent duplicate submissions and map server validation
errors back to fields with `setError`. Preserve values on failure. Persist only
an explicitly required draft. See
[React Hook Form reset](https://react-hook-form.com/docs/useform/reset),
[Zod basics](https://zod.dev/basics), and
[Component guidelines](component-guidelines.md#interaction-and-accessibility).

This illustrative example pairs React Hook Form with a Zod schema in a
workspace that has installed `react-hook-form`, `zod`, and
`@hookform/resolvers`:

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const inviteSchema = z.object({
  email: z.email('Enter a valid email address.'),
  role: z.enum(['viewer', 'editor']),
});

type InviteFormValues = z.infer<typeof inviteSchema>;

export function useInviteForm(onSubmitInvite: (values: InviteFormValues) => Promise<void>) {
  const form = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '', role: 'viewer' },
  });

  return { ...form, onSubmit: form.handleSubmit(onSubmitInvite) };
}
```

## URL state

Prefer URL search parameters for shareable, bookmarkable state such as search
queries, filters, sorting, pagination, and invite codes. Validate parameters at
the route boundary, provide safe defaults, and pass typed values to the
feature. Update related parameters together, such as resetting the page on a
filter change, and preserve unrelated parameters. Use replace for transient
edits and push for navigation steps users should revisit with Back. Keep
unsubmitted search drafts local and avoid mirroring committed URL values in
Zustand or Redux.

Use React Router's `useSearchParams` in Vite, preferring the functional updater
`setSearchParams((prev) => ...)` to avoid stale parameter snapshots while
preserving the configured `basename`. In Next.js 16, `await` page `searchParams`
on the server (or unwrap a passed promise with `use()` in a Client Component)
or read `useSearchParams` from `next/navigation` in a Client Component and
update through navigation. See
[React Router search parameters](https://reactrouter.com/api/hooks/useSearchParams)
and [Next.js search parameters](https://nextjs.org/docs/app/api-reference/functions/use-search-params).

```ts
import { useSearchParams } from 'react-router-dom';

type CatalogFilter = 'all' | 'available' | 'unavailable';

export function useCatalogFilter() {
  const [params, setParams] = useSearchParams();
  const value = params.get('filter');
  const filter: CatalogFilter = value === 'available' || value === 'unavailable' ? value : 'all';

  function setFilter(nextFilter: CatalogFilter) {
    setParams(
      (prev) => {
        const nextParams = new URLSearchParams(prev);
        if (nextFilter === 'all') nextParams.delete('filter');
        else nextParams.set('filter', nextFilter);
        nextParams.delete('page');
        return nextParams;
      },
      { replace: true },
    );
  }

  return { filter, setFilter };
}
```

## Subscriptions and performance

Subscribe to the smallest useful value with a focused Zustand selector (using
`useShallow` from `zustand/react/shallow` when deriving an object or array) or
a TanStack Query `select` option when a consumer needs only part of a response.
Avoid selectors that return fresh object references on every update. Keep
fast-changing values out of broad Context providers. Derive values from current
inputs and skip effects that write those values back into state. Profile before
adding memoization or splitting providers. See
[Performance](performance.md#rendering-and-assets).

## Persistence and session boundaries

Persist only non-sensitive values with a clear reload or cross-session need,
such as theme or language preferences. Validate saved values and fall back when
storage is unavailable. Keep credentials and sensitive data out of Web Storage
and URLs. Treat frontend authentication state as UI input and enforce
authorization on the server. See
[Security](security.md#authentication-and-authorization).

For authenticated or session-scoped features, define what resets on logout,
expiry, or account switch. Stop old-session polling and fetches, revoke
temporary object URLs, cancel and remove user-scoped TanStack Query (or RTK
Query) cache entries, reset user-owned Zustand or Redux stores and drafts, and
ignore late results from the old session, including mutation results. Partition
private cache keys by account or session scope without including credentials.
Global nonprivate preferences may survive the reset.

## Testing and incremental adoption

Colocate tests with the state owner. Unit-test reducers, Zustand store
transitions and selectors, schema validation, and parameter parsing with
representative edge cases. Integration-test observable UI with fresh providers,
fresh `QueryClient` instances, and reset or fresh Zustand or Redux stores per
test. Cover query and mutation failures, optimistic rollback where used, form
validation and resets, URL reload and Back, and session cleanup when those
paths change. See [Testing strategy](testing-strategy.md).

Keep working implementations in place and adopt new patterns incrementally
only when a concrete change calls for them:

- **Account scope.** Implement cache scoping and reset behavior when an app
  adds accounts with logout or switching, while preserving existing in-memory
  or anonymous session flows where used.
- **No forced migrations.** Inline form rules, feature reducers, and uncached
  workflow polling do not require migration to Zustand, TanStack Query, or Zod
  resolvers unless future requirements justify the added dependency.
- **App-specific state notes.** Document workspace-specific reducers, storage
  keys, and session persistence details in each owning `apps/<app>/README.md`.
