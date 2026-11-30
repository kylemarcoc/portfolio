# React Routing and URL State Guardrails

## Scope and ownership

Routing and URL state owns **shareable view state and navigation lifecycle**: treating the URL (path and search params) as the single source of truth for shareable filters, search queries, pagination, sorting, tabs, and selections; typed boundary parsing and canonical serialization of path and search params; intentional `push` vs. `replace` history semantics; preserving unrelated query parameters (`utm_*`, feature flags, return keys); deep-link, hard-reload, Back/Forward, and 404/not-found resilience; and transition lifecycle (`document.title`, scroll restoration, and unsaved-draft guards).

Non-overlapping rules live in sibling docs and skills: [Architecture](architecture.md) owns `src/app/router.tsx` wiring and thin `src/routes/` composition; [Release & Deployment](release-and-deployment.md) owns host rewrite rules and `Cache-Control` headers for HTML entrypoints vs. hashed chunks; [Security](security.md) owns `toSafeInternalRedirect`, `http:`/`https:` allowlists, keeping PII/tokens out of URLs, and treating client route guards as UX-only; [Error Handling](error-handling.md) owns route `ErrorBoundary` `resetKeys` and guarded one-time stale-chunk reloads; [Performance](performance.md) owns route code splitting (`React.lazy` + `<Suspense>`) and fetch-waterfall prevention; [Accessibility](accessibility.md) owns landmarks, heading order, keyboard focus, and `aria-current="page"`; [Zod](../framework-agnostic/zod.md) owns runtime schema combinators (`z.stringbool()`, `safeParse`); [React Hook Form](../react-libraries/react-hook-form.md) owns local form drafts ([State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md) covers dedicated client/server state layers if added); and [React Web Engineering](../../../.agents/skills/react-web-engineering/SKILL.md) plus [React Release Verification](../../../.agents/skills/react-web-release-verification/SKILL.md) govern architectural route planning and deployed deep-link verification.

## Guardrails

### Do

- **Treat the URL as the single source of truth for shareable state:** read path and search params at the route boundary and derive query keys, child props, and UI state directly from parsed URL values ([State and data ownership](../README.md#state-and-data-ownership)).
- **Validate and parse route and search params at the boundary:** parse untrusted URL strings—including dynamic path params (`/:id`) guarded against `URIError` from malformed `%`-encoding on decode—through a runtime schema (`safeParse` with explicit fallback defaults for search params, or a not-found transition for invalid path params) so malformed, missing, or out-of-range params degrade cleanly rather than crashing; see [Zod](../framework-agnostic/zod.md) for safe boolean and numeric combinators.
- **Serialize URL updates canonically while preserving unrelated keys:** clone existing `URLSearchParams` before setting or deleting route-owned keys so external params (`utm_*`, experiment flags, callback params) survive, omit empty or default values, and reset dependent params (such as `page`) when filter or sort inputs change.
- **Choose `replace` vs. `push` history semantics intentionally:** use `replace` for incremental typing/filters, slider scrubs, and automatic canonicalization; use `push` for discrete navigation steps (page changes, tab switches, detail routes).
- **Use router `<Link>` / `<a href>` controls for route transitions:** preserve native browser behavior (middle-click, open-in-new-tab, URL preview) and active-route state (`aria-current`, see [Accessibility](accessibility.md)).
- **Define explicit 404 boundaries and verify deep-link reload parity:** configure a catch-all not-found route separate from error boundaries, ensure hard reloads on nested paths render identically to client transitions, and verify host rewrite rules ([React Release Verification](../../../.agents/skills/react-web-release-verification/SKILL.md)).
- **Manage navigation lifecycle cleanly:** set descriptive `document.title` values per route, coordinate scroll restoration (reset to top on new routes; preserve on Back/Forward), and guard unsaved form drafts against accidental route exits or tab closes.

### Don't

- **Never mirror URL search params into `useState`, Zustand, or Redux** and sync them back with `useEffect`, which causes stale state, render loops, and broken Back/Forward navigation.
- **Never apply raw JS `Number(param)` (`""` → `0`) or `Boolean(param)` (`"false"` → `true`)** directly to query strings; validate with a schema instead.
- **Never push history entries on every filter keystroke or canonicalization redirect**, burying the user's prior page under redundant Back entries.
- **Never overwrite `URLSearchParams` from scratch** (`new URLSearchParams({ ... })`), which silently drops unrelated query parameters owned elsewhere.
- **Never serialize unbounded JSON blobs or non-shareable ephemeral UI state into URLs** (keep URLs compact and public; see [Security](security.md) for sensitive data, tokens, and PII).
- **Never trigger full-page `window.location.href` reloads for internal SPA navigation**, and never omit a catch-all 404/not-found boundary.

### Router contract mapping

| Core contract                | React Router                                                                                                          | TanStack Router                                        | Next.js App Router                                                             |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Search-param validation      | Parse `useSearchParams()` at route boundary with Zod                                                                  | Route `validateSearch` with Zod adapter                | Validate `searchParams` prop (Server) or `useSearchParams()` (Client) with Zod |
| `push` vs. `replace`         | `setSearchParams(next, { replace })` / `navigate(..., { replace })`                                                   | `navigate({ search: (prev) => ..., replace })`         | `router.push(...)` vs. `router.replace(...)`                                   |
| Active link / `aria-current` | `<NavLink>` (applies `aria-current="page"`)                                                                           | `<Link activeProps={{ 'aria-current': 'page' }}>`      | `<Link>` with `aria-current={isActive ? 'page' : undefined}`                   |
| Unsaved-changes guard        | `useBlocker(isDirty)` + `beforeunload`                                                                                | `useBlocker({ shouldBlockFn })` + `enableBeforeUnload` | `beforeunload` + guarded link/navigation handler                               |
| 404 / not-found boundary     | Catch-all `path: '*'` route (`errorElement` in Data/Framework mode via `createBrowserRouter` / RR v7 for thrown 404s) | `notFoundComponent` + `notFound()`                     | Sibling `not-found.tsx` + `notFound()`                                         |

## Minimal patterns

### Zod search-param parser and canonical serializer (Zod v4; note v3 fallback)

```ts
import { z } from 'zod';

const catalogSearchSchema = z.object({
  q: z.string().max(100).catch(''),
  page: z.string().trim().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1)).catch(1),
  // Zod v4+: z.stringbool(). On Zod v3, use z.enum(['true', 'false']).transform((v) => v === 'true').catch(false).
  archived: z.stringbool().catch(false),
  sort: z.enum(['updated', 'name']).catch('updated'),
});

export type CatalogSearch = z.infer<typeof catalogSearchSchema>;

export const DEFAULT_CATALOG_SEARCH: CatalogSearch = {
  q: '',
  page: 1,
  archived: false,
  sort: 'updated',
};

export function parseCatalogSearch(input: string | URLSearchParams): CatalogSearch {
  const params = typeof input === 'string' ? new URLSearchParams(input) : input;
  const result = catalogSearchSchema.safeParse({
    q: params.get('q') ?? undefined,
    page: params.get('page') ?? undefined,
    archived: params.get('archived') ?? undefined,
    sort: params.get('sort') ?? undefined,
  });
  return result.success ? result.data : DEFAULT_CATALOG_SEARCH;
}

export function serializeCatalogSearch(
  next: CatalogSearch,
  currentSearch: string | URLSearchParams = '',
): string {
  // Clone existing search params so unrelated keys (e.g., utm_*, flags) stay intact.
  const params = new URLSearchParams(currentSearch);

  if (next.q.trim()) params.set('q', next.q);
  else params.delete('q');

  if (next.page > 1) params.set('page', String(next.page));
  else params.delete('page');

  if (next.archived) params.set('archived', 'true');
  else params.delete('archived');

  if (next.sort !== DEFAULT_CATALOG_SEARCH.sort) params.set('sort', next.sort);
  else params.delete('sort');

  const query = params.toString();
  return query ? `?${query}` : '';
}
```

### Explicit `push` vs. `replace` URL update helper

```ts
export type NavigateSearch = (search: string, options: { replace: boolean }) => void;

export function updateCatalogSearch(
  currentSearch: string | URLSearchParams,
  patch: Partial<CatalogSearch>,
  navigate: NavigateSearch,
): void {
  const current = parseCatalogSearch(currentSearch);
  const isFilterChange =
    patch.q !== undefined || patch.archived !== undefined || patch.sort !== undefined;

  const next: CatalogSearch = {
    ...current,
    ...patch,
    // Reset pagination when filter criteria change unless a page was explicitly requested.
    page: isFilterChange && patch.page === undefined ? 1 : (patch.page ?? current.page),
  };

  navigate(serializeCatalogSearch(next, currentSearch), { replace: isFilterChange });
}
```

### Thin route deriving query state, `ErrorBoundary` reset keys, and `document.title`

```tsx
import { useEffect, useState, type SubmitEvent } from 'react';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { CatalogResults } from '@/features/catalog/components/CatalogResults';
import {
  parseCatalogSearch,
  serializeCatalogSearch,
  updateCatalogSearch,
  type NavigateSearch,
} from './catalogSearch';

interface CatalogRouteProps {
  searchString: string;
  onNavigateSearch: NavigateSearch;
}

export function CatalogRoute({ searchString, onNavigateSearch }: CatalogRouteProps) {
  const search = parseCatalogSearch(searchString);
  const canonicalKey = serializeCatalogSearch(search);
  const [draftQuery, setDraftQuery] = useState(search.q);
  const [syncedQuery, setSyncedQuery] = useState(search.q);

  // Resync draft input on external URL transitions (e.g. Back/Forward or Clear filters) without useEffect loops.
  if (search.q !== syncedQuery) {
    setSyncedQuery(search.q);
    setDraftQuery(search.q);
  }

  useEffect(() => {
    const trimmed = search.q.trim();
    document.title = trimmed ? `Search: ${trimmed} - Product Catalog` : 'Product Catalog';
  }, [search.q]);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // If debouncing live search instead of form submit, guard `event.nativeEvent.isComposing` for IME input.
    updateCatalogSearch(searchString, { q: draftQuery }, onNavigateSearch);
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <h1 className="text-xl font-semibold">Product Catalog</h1>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="search"
          aria-label="Search catalog"
          value={draftQuery}
          onChange={(event) => setDraftQuery(event.target.value)}
        />
        <button type="submit">Search</button>
      </form>
      <ErrorBoundary resetKeys={[canonicalKey]}>
        <CatalogResults search={search} />
      </ErrorBoundary>
    </main>
  );
}
```

## Verification and references

- Unit-test parser and serializer edge cases: `""`, `"false"`, `"0"`, `"-1"`, `"NaN"`, unknown enum values, default-key omission, `page` reset on filter changes, and preservation of unrelated query parameters.
- Verify deep-link entry on nested routes, hard reload parity, Back/Forward stack behavior (`replace` vs. `push`), 404 rendering on unknown paths, and `aria-current="page"` on active navigation links in browser tests ([Testing](testing.md)).
- Skill and sibling references: [React Web Engineering](../../../.agents/skills/react-web-engineering/SKILL.md), [React Release Verification](../../../.agents/skills/react-web-release-verification/SKILL.md), [Release & Deployment](release-and-deployment.md), [Architecture](architecture.md), [Security](security.md), [Error Handling](error-handling.md), [Performance](performance.md), [Accessibility](accessibility.md), [Zod](../framework-agnostic/zod.md), [React Hook Form](../react-libraries/react-hook-form.md), [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md).
- Maintainer and standards docs: [MDN URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams), [MDN History API](https://developer.mozilla.org/en-US/docs/Web/API/History_API), [WAI-ARIA aria-current](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current).
