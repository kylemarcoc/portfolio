# Performance

Measure a user journey on a production build before optimizing it. Start with
what the user waits for—such as initial route rendering, interactive list
filtering, or a server-backed workflow step. Identify the cost in a trace, make
the smallest change that addresses it, and repeat the same measurement.
Separate browser rendering, network transfer, and backend processing so the
change targets the work that causes the delay.

## Choosing an optimization

| Observed problem                                  | Try first                                                                                                                              | Evidence to compare                                                                            |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Slow initial render with much unused JavaScript   | Inspect the entry graph and defer a large secondary route or feature                                                                   | Initial JavaScript bytes, parse and execution time, LCP, and first use of the deferred feature |
| Slow interaction with repeated React updates      | Scope the state or subscription and remove redundant synchronization. Memoize an expensive calculation or subtree if it remains costly | React commit durations and browser interaction timing before and after                         |
| Slow scrolling or filtering in a large collection | Limit records fetched or rendered. Virtualize when the interaction needs continuous scrolling                                          | DOM size, scripting and layout time, scroll behavior, and keyboard focus                       |
| Repeated requests or long request chains          | Reuse cached results, run independent reads concurrently, and cancel superseded reads                                                  | Request count, transferred bytes, and time to usable data                                      |
| Late or shifting primary content                  | Identify the LCP element or shift source. Reserve space and prioritize the critical resource                                           | LCP phases, layout shifts, and image or font requests at relevant widths                       |
| Slow server job, preview, or file export          | Time upload, job wait and execution, and file transfer separately                                                                      | Stage durations on the same representative fixture and environment                             |

## Rendering and assets

### React rendering and memoization

React can render a component after its own state changes, a consumed context
or store subscription updates, or its parent renders. A render calculates the
next UI. Measure its cost and any subsequent commit, layout, or paint before
changing the component. Keep interaction state near its consumers. Lift it to
the nearest common owner when siblings share it. Subscribe to the specific
state the view uses. Derive cheap values during render, put interaction-driven
work in event handlers, and reserve Effects for external synchronization.
Check that an Effect's updates cannot repeatedly change its own dependencies.
Use durable IDs as keys in dynamic collections. Move expensive synchronous
work out of the render path when the trace shows it blocks an interaction.
See [Component guidelines](component-guidelines.md) and
[State management](state-management.md#subscriptions-and-performance).

| Tool          | When it helps                                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `memo`        | An expensive child often renders when its parent updates and usually receives unchanged props. Its own state or consumed context can still update it.              |
| `useMemo`     | A pure calculation is expensive, its inputs often stay unchanged, and the cache saves measurable work. It can also stabilize a computed prop for a memoized child. |
| `useCallback` | A memoized child or another consumer benefits from a stable function identity. Use it where that identity matters to the consumer.                                 |

Include every reactive dependency and keep the behavior correct if React
recomputes or re-renders. Avoid custom prop comparisons unless measured, and
compare function props too if using one. Compare commit time and browser
interaction time on the same user path. See React's references for
[`memo`](https://react.dev/reference/react/memo),
[`useMemo`](https://react.dev/reference/react/useMemo), and
[`useCallback`](https://react.dev/reference/react/useCallback).

This example caches filtering when a large list is expensive to scan and
unrelated UI updates often leave both inputs unchanged. Start with the plain
calculation and keep the cache when profiling supports it:

```tsx
import { useMemo } from 'react';

type ResultItem = { id: string; label: string };

export function FilterableList({ items, query }: { items: readonly ResultItem[]; query: string }) {
  const matchingItems = useMemo(() => {
    const search = query.trim().toLowerCase();
    return items.filter((item) => item.label.toLowerCase().includes(search));
  }, [items, query]);

  return (
    <ul>
      {matchingItems.map((item) => (
        <li key={item.id}>{item.label}</li>
      ))}
    </ul>
  );
}
```

The workspace builds currently run without React Compiler. If an app adopts
it, verify the build integration and third-party compatibility, including the
shared virtualizers. Compare traces before adding or removing manual
memoization. The compiler can memoize components, values, and functions in
code it compiles. Keep any required stable-identity contract explicit. See
[React Compiler](https://react.dev/learn/react-compiler/introduction) and
the [Next.js configuration option](https://nextjs.org/docs/app/api-reference/config/next-config-js/reactCompiler).

### Images, fonts, and motion

- Serve images close to their displayed size. Use `srcSet` with accurate
  `sizes` for responsive widths, or `picture` for alternate formats and art
  direction. Evaluate AVIF or WebP against the current asset for transfer size,
  decode cost, and visual quality. Reserve space with dimensions or a stable
  CSS aspect ratio. Avoid fetching hidden responsive artwork on viewports where
  it is not displayed.
- Use `loading="lazy"` for images reliably below the fold. Keep the measured
  LCP image discoverable as early as the app allows and eager. Consider
  `fetchPriority="high"` for that request when the waterfall supports it.
  Verify the LCP element at each important viewport. See
  [LCP resource loading](https://web.dev/articles/optimize-lcp) and
  [native image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading).
- Keep the shared font stacks where they serve the design. If a web font is
  required, serve only the weights and character sets in use, prefer WOFF2,
  and choose `font-display` and fallback metrics to limit invisible text and
  shifts. Verify character coverage across all configured locales. Preload only
  a critical font used on that page. See
  [font loading practices](https://web.dev/articles/font-best-practices).
- Preserve layout dimensions, responsive behavior, and the shared
  [reduced-motion behavior](../packages/ui/README.md#motion-utilities).

## Lazy loading

### Vite + React Router apps

Keep the main entry path available early. Prefer a route boundary for an
expensive secondary route, and defer an individual feature or optional SDK
(via dynamic `import()`) when it is heavy, optional, or only needed after an
interaction. Keep small, frequently used components statically imported.

In React Router declarative mode (`BrowserRouter` + `Routes`), use module-scope
`React.lazy` and `Suspense` for component code splitting (route-object `lazy`
belongs to data routers). See
[React Router modes](https://reactrouter.com/start/modes) and
[React lazy](https://react.dev/reference/react/lazy).

```tsx
import { lazy, Suspense } from 'react';

const SecondaryPage = lazy(() => import('../../routes/SecondaryPage/SecondaryPage'));

export function DeferredSecondary({ loadingLabel }: { loadingLabel: string }) {
  return (
    <Suspense fallback={<p role="status">{loadingLabel}</p>}>
      <SecondaryPage />
    </Suspense>
  );
}
```

Place the boundary around the region that can wait. Keep the shell and
navigation usable and reserve space in the production fallback. Start known
independent reads alongside code loading where it saves a round trip. Avoid
chains of deferred components that each discover their next request only after
mounting. Measure cold entry and first navigation, including the cost of any
prefetch. `Suspense` handles the pending import; an error boundary handles a
rejected import. Verify an accessible recovery path and test an obsolete chunk
after deployment. Vite exposes `vite:preloadError` for failed dynamic imports.
Offer a controlled reload for stale assets and avoid automatic reload loops or
losing unsaved work. See
[React Suspense](https://react.dev/reference/react/Suspense) and
[Vite load error handling](https://vite.dev/guide/build#load-error-handling).

### Next.js App Router apps

Keep routes and layouts in the framework's segment structure and keep
`'use client'` boundaries narrow. Let Next.js split routes automatically. Use
`loading.tsx` or targeted `Suspense` for a segment waiting on server content,
and `error.tsx` where segment recovery is needed. Use `next/dynamic` for a
measured optional Client Component and a dynamic `import()` for a heavy library
needed only by an action or background job. Place dynamic component imports
inside a Client Component when splitting client code, and keep heavy server
engines strictly behind `import 'server-only';`. See
[Next.js lazy loading](https://nextjs.org/docs/app/guides/lazy-loading),
[loading UI](https://nextjs.org/docs/app/api-reference/file-conventions/loading),
[error UI](https://nextjs.org/docs/app/api-reference/file-conventions/error),
and [Architecture](architecture.md#imports-and-cross-feature-communication).

## Virtualization

Start with a bounded page or list. Move filtering and pagination to the API
when dataset size or transfer cost exceeds what the client can reasonably
handle.

When rendering or scrolling a large collection is expensive and users need a
continuous view, evaluate the existing `@portfolio/ui/virtualized` exports
(powered by TanStack Virtual and exercised in shared UI tests and Storybook).
Consumers declare the optional `@tanstack/react-virtual` peer in their own
workspace when adopting the subpath. Compare DOM count, scrolling, and
interaction latency against the current view on realistic data. See
[Shared UI entry points](../packages/ui/README.md#entry-points).

```tsx
import { VirtualizedList } from '@portfolio/ui/virtualized';

type Result = { id: string; title: string };

export function ResultList({ items, label }: { items: readonly Result[]; label: string }) {
  return (
    <VirtualizedList
      items={items}
      ariaLabel={label}
      height={320}
      estimateSize={48}
      getItemKey={(item) => item.id}
      renderItem={(item) => item.title}
    />
  );
}
```

Give the scroll container a bounded size. Use stable row IDs for identity
when items reorder or resize. Estimate row heights and measure variable rows.
The shared list attaches TanStack's `measureElement` with a `data-index` to
each rendered row. Check size changes after image loads, viewport changes, and
text wrapping. Tune overscan after checking fast scrolls for gaps and excess
DOM. Preserve list or table semantics, logical positions, and keyboard access
when rows unmount. Keep focus on a mounted target, or scroll the target into
view before moving focus. Verify selection, focus, and screen-reader context
after filtering or scrolling. See the
[shared list](../packages/ui/src/components/Virtualized/VirtualizedList/VirtualizedList.tsx),
[TanStack Virtual API](https://tanstack.com/virtual/latest/docs/api/virtualizer),
and [accessibility guidance](component-guidelines.md#interaction-and-accessibility).

## Network and processing

- When using TanStack Query v5, reuse cache entries and keys for equivalent
  requests, choose `staleTime` and `gcTime` from product freshness
  requirements, run independent reads concurrently, and forward `AbortSignal`
  to the transport so obsolete reads cancel cleanly. See
  [State management](state-management.md#server-state),
  [API design](api-design.md#queries-and-request-lifetime), and
  [TanStack Query cancellation](https://tanstack.com/query/v5/docs/framework/react/guides/query-cancellation).
- For server-backed binary processing and background jobs, transfer large files
  directly between the browser and private object storage using signed URLs so
  files bypass serverless request body limits. Retain cancellation of obsolete
  waits, enforce input size, memory/pixel, and job concurrency caps, and use
  synthetic non-sensitive fixtures for measurements. Document app-specific
  resource limits in each owning `apps/<app>/README.md`.

## Bundle optimization

Inspect production output, the route's actual Network requests, and their
initiators before changing dependencies or bundling. Compare raw emitted sizes
and compressed transfer bytes using the same encoding. Review which chunks are
needed on cold entry, which are reused on warm navigation, and what scripts
cost to parse and execute. If the largest sources are unclear, inspect a local
bundle module report or source map with a compatible analyzer.

Tree shaking prunes unused exports when the bundler can determine they are
safe to drop. Code splitting defers when reachable code is downloaded and
executed. Prefer ESM and supported selective imports, including the shared
UI's public subpaths, and check the emitted result. Preserve intentional CSS
side effects and keep compatibility polyfills only where the supported browsers
need them. Inspect [package-lock.json](../package-lock.json) for duplicate
large dependencies and prefer an existing small helper to a heavy dependency
for a trivial operation. See
[Coding standards](coding-standards.md#dependencies-and-review) and the
[UI package manifest](../packages/ui/package.json).

Vite 8 uses Rolldown for production bundling. Custom chunk settings use
`build.rolldownOptions` (including `output.codeSplitting`), while older
`build.rollupOptions` is a deprecated alias. Keep automatic grouping until a
trace shows a concrete caching or loading benefit from changing it. Verify the
installed configuration surface and compare entry, deferred, and shared chunks
after any experiment. See
[Vite 8 migration guide](https://vite.dev/guide/migration),
[Vite build options](https://vite.dev/config/build-options), and
[Rolldown chunk options](https://rolldown.rs/reference/OutputOptions.codeSplitting).

## Core Web Vitals

Google's **good** thresholds are evaluated at the 75th percentile of page
visits, segmented by mobile and desktop where data is available. Use these as
field targets. See [Web Vitals](https://web.dev/articles/vitals).

| Metric                          | Measures                                                                              | Good     | Where to investigate                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------- |
| Largest Contentful Paint (LCP)  | Time from navigation to painting the largest eligible in-viewport image or text block | ≤ 2.5 s  | Identify the element and break down server response, resource discovery, transfer, and render delay. |
| Interaction to Next Paint (INP) | Latency of a near-worst qualifying interaction during the visit                       | ≤ 200 ms | Reproduce the slow interaction and inspect input delay, event-handler work, and presentation delay.  |
| Cumulative Layout Shift (CLS)   | Unexpected layout movement in the largest shift burst                                 | ≤ 0.1    | Inspect shift clusters for late assets, font swaps, inserted content, and unstable fallbacks.        |

PageSpeed Insights combines Lighthouse lab diagnostics with Chrome UX Report
field data for eligible public URLs. Check whether the field sample applies to
the URL or only its origin and use the reported collection window. Lab traces
describe a controlled run. Lighthouse Total Blocking Time helps diagnose
main-thread congestion during loading. Use a traced interaction to investigate
INP and field data to assess its percentile. See
[PageSpeed Insights](https://developers.google.com/speed/docs/insights/v5/about),
[Total Blocking Time](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time),
and [INP diagnostics](https://web.dev/articles/optimize-inp).

## Measuring changes

1. Choose the route, interaction, and success metric using a representative
   non-sensitive fixture, and record the baseline commit.
2. Build the baseline and candidate with the same lockfile unless the change
   targets dependencies. Use the same browser version, device or viewport, CPU
   and network settings, fixtures, cache state, and deployment base. Run the
   workspace's production build (`preview` for Vite apps, `start` for Next.js
   apps with required services). See
   [build and preview scripts](../README.md#checks-and-builds) and
   [release checks](testing-strategy.md#release-checks).
3. Capture repeated cold-load and warm-navigation runs separately. Use Chrome
   DevTools Performance and Network for browser tasks, waterfalls, layout, and
   paint. Use Lighthouse for repeatable load diagnostics. Use React DevTools
   Profiler to identify components and update sources. If a production React
   build omits profiling, use a separate profiling build or development trace
   for attribution and recheck overall timing on the normal production build.
   See
   [Chrome Performance](https://developer.chrome.com/docs/devtools/performance/overview)
   and [React Profiler](https://react.dev/reference/react/Profiler).
4. Report the route, commits, conditions, run count, median and spread, and
   before-and-after metrics with traces where appropriate. Reproduce a
   regression before acting when the change is within normal run variation.
   Check accessibility, layout, fallbacks, and user-visible behavior on
   affected devices. See [Testing strategy](testing-strategy.md#frontend-validation).

The repository has Vitest behavior checks, shared UI stories, and CI production
builds. It currently has no configured bundle analyzer, Lighthouse audit,
performance budget gate, or real-user monitoring. Consider real-user monitoring
only where field coverage and a recurring decision justify the cost. Agree on
route labels, sample volume, device breakdown, and privacy before collecting
data. Keep document contents, signed URLs, and session identifiers out of
telemetry. See [CI](../.github/workflows/ci.yml) and [Security](security.md).

## Performance budgets

Once a route has a repeatable baseline, set limits from its use case and
supported device and network conditions. Specify the journey, metric, units,
and cache state (for example, compressed initial JavaScript for an entry route,
input-to-paint time for a live filter, or end-to-end wait for a representative
processing job). Use field Web Vitals where there is adequate coverage. Set
thresholds per route with a margin for measured variation. Keep emitted build
bytes and actual network transfer budgets distinct.

A future CI check can record route entry and dependency sizes from production
build output, then compare them with an approved baseline. Run controlled
browser checks on fixed fixtures for important interactions, collect repeated
runs, and start with reporting while establishing variance. Gate repeatable
regressions against the agreed thresholds. Review exceptions with the route
owner. Record the measured cost, user benefit, and an expiry or review
condition. Validate runtime behavior separately using the
[testing strategy](testing-strategy.md#choosing-checks).

## Common anti-patterns

| Avoid                                                                              | Prefer                                                                            |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Adding `memo`, `useMemo`, or `useCallback` throughout a tree                       | Find the triggering update and measure the expensive work.                        |
| Eagerly loading every route or splitting each small component                      | Keep critical paths together and defer substantial work when it helps.            |
| Rendering thousands of nodes or doing expensive synchronous work on each keystroke | Bound the result set and profile data preparation and rendering separately.       |
| Importing a large package for a small operation                                    | Reuse a supported focused import or a small existing implementation.              |
| Duplicate reads, blanket refetches, and chained independent requests               | Reuse keys, invalidate narrowly, and start independent work together.             |
| Full-size critical images with delayed discovery or shifting layout                | Size assets to their use, prioritize the measured LCP request, and reserve space. |
| Reporting gains without matched measurements                                       | Capture the baseline and compare repeated runs under the same conditions.         |

## Incremental adoption

Adopt improvements in the owning feature, route, or shared package and retain
existing public contracts, mobile layouts, keyboard behavior, and reduced
motion. Use the installed tools first. Budget values, monitored routes, field
collection, and compiler adoption remain future decisions that depend on
baseline evidence. Document app-specific profiling candidates or limits in each
owning `apps/<app>/README.md`. See [Feature structure](feature-structure.md)
and [Architecture](architecture.md#exceptions-and-incremental-adoption).
