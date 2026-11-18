# Performance

Measure a user journey on a production build before optimizing it. Start with
what the user waits for, such as seeing the portfolio introduction, filtering
products, or reviewing a PDF page. Identify the cost in a trace, make the
smallest change that addresses it, and repeat the same measurement. Separate
browser rendering, network transfer, and backend processing so the change
targets the work that causes the delay.

## Choosing an optimization

| Observed problem                                  | Try first                                                                                                                              | Evidence to compare                                                                            |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Slow initial render with much unused JavaScript   | Inspect the entry graph and defer a large secondary route or feature                                                                   | Initial JavaScript bytes, parse and execution time, LCP, and first use of the deferred feature |
| Slow interaction with repeated React updates      | Scope the state or subscription and remove redundant synchronization. Memoize an expensive calculation or subtree if it remains costly | React commit durations and browser interaction timing before and after                         |
| Slow scrolling or filtering in a large collection | Limit records fetched or rendered. Virtualize when the interaction needs continuous scrolling                                          | DOM size, scripting and layout time, scroll behavior, and keyboard focus                       |
| Repeated requests or long request chains          | Reuse cached results, run independent reads concurrently, and cancel superseded reads                                                  | Request count, transferred bytes, and time to usable data                                      |
| Late or shifting primary content                  | Identify the LCP element or shift source. Reserve space and prioritize the critical resource                                           | LCP phases, layout shifts, and image or font requests at relevant widths                       |
| Slow PDF preview or export                        | Time upload, job wait and execution, and file transfer separately                                                                      | Stage durations on the same representative PDF and environment                                 |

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
calculation and keep the cache when profiling supports it.

```tsx
import { useMemo } from 'react';

type Finding = { id: string; label: string };

export function FindingList({ findings, query }: { findings: readonly Finding[]; query: string }) {
  const matchingFindings = useMemo(() => {
    const search = query.trim().toLowerCase();
    return findings.filter((finding) => finding.label.toLowerCase().includes(search));
  }, [findings, query]);

  return (
    <ul>
      {matchingFindings.map((finding) => (
        <li key={finding.id}>{finding.label}</li>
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
  `sizes` for responsive widths, or `picture` for alternate formats and
  art direction. Evaluate AVIF or WebP against the current asset for transfer
  size, decode cost, and visual quality. Reserve space with dimensions or a
  stable CSS aspect ratio.
- Use `loading="lazy"` for images reliably below the fold. Keep the measured
  LCP image discoverable as early as the app allows and eager. Consider
  `fetchPriority="high"` for that request when the waterfall supports it.
  Verify the LCP element at each important viewport. See
  [LCP resource loading](https://web.dev/articles/optimize-lcp) and
  [native image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading).
- Keep the shared font stacks where they serve the design. If a web font is
  required, serve only the weights and character sets in use, prefer WOFF2,
  and choose `font-display` and fallback metrics to limit invisible text
  and shifts. Check both English and Filipino where supported. Preload only
  a critical font used on that page. See
  [font loading practices](https://web.dev/articles/font-best-practices).
- The [portfolio hero](../apps/portfolio/src/routes/HomePage/HeroSection.tsx)
  reserves portrait dimensions and uses a tiny inline source at widths where
  the portrait is hidden. Verify narrow and wide asset requests when changing
  it. The storefront [product card](../apps/storefront/src/features/cart/components/ProductCard.tsx)
  reserves image height through CSS. Preserve layout dimensions, responsive
  behavior, and the shared [reduced-motion behavior](../packages/ui/README.md#motion-utilities).

## Lazy loading

The portfolio and storefront use React Router 7.18.5 in declarative mode with
`BrowserRouter` and `Routes`. Their current routes use static imports. Keep
the main entry path available early. Prefer a route boundary for an expensive
secondary route. Defer an individual feature when it is heavy, optional, or
only needed after an interaction. Keep small, frequently used components
together. In declarative mode, use module-scope `React.lazy` and `Suspense`
for component code. Route-object `lazy` belongs to data routers. See
[React Router modes](https://reactrouter.com/7.18.5/start/modes) and
[React lazy](https://react.dev/reference/react/lazy).

This illustrates the boundary for the portfolio's existing catch-all page.
Use the pattern when the production bundle shows meaningful savings.

```tsx
import { lazy, Suspense } from 'react';

const NotFoundPage = lazy(() => import('../../routes/NotFoundPage/NotFoundPage'));

export function DeferredNotFound({ loadingLabel }: { loadingLabel: string }) {
  return (
    <Suspense fallback={<p role="status">{loadingLabel}</p>}>
      <NotFoundPage />
    </Suspense>
  );
}
```

Place the boundary around the region that can wait. Keep the shell and
navigation usable and reserve space in the production fallback. Start known
independent reads alongside code loading where it saves a round trip. Avoid
chains of deferred components that each discover their next request only
after mounting. Measure cold entry and first navigation, including the cost
of any prefetch. `Suspense` handles the pending import. An error boundary
handles a rejected import. Verify an accessible recovery path and test an
obsolete chunk after deployment. Vite exposes `vite:preloadError` for failed
dynamic imports. Offer a controlled reload for stale assets and avoid
automatic reload loops or losing unsaved work. See
[React Suspense](https://react.dev/reference/react/Suspense) and
[Vite load error handling](https://vite.dev/guide/build#load-error-handling).

The sanitiser uses Next.js 16.4.5 App Router. Keep the route and layout in the
framework's segment structure and client boundaries narrow. Let Next.js
split routes. Use `loading.tsx` or targeted Suspense for a segment waiting
on server content, and `error.tsx` where segment recovery is needed.
Use `next/dynamic` for a measured optional Client Component and a dynamic
`import()` for a library needed only by an action. Place the dynamic component
import inside a Client Component when splitting client code. Keep the PDF
engine and private workflow operations on the server. See
[Next.js lazy loading](https://nextjs.org/docs/app/guides/lazy-loading),
[loading UI](https://nextjs.org/docs/app/api-reference/file-conventions/loading),
[error UI](https://nextjs.org/docs/app/api-reference/file-conventions/error),
and [Architecture](architecture.md#imports-and-cross-feature-communication).

## Virtualization

Start with a bounded page or list. The storefront currently filters then
paginates the catalog in pages of ten and memoizes the filtered list and cart
summary. Preserve consistent filtering, pagination, and totals. Move filtering
and pagination to the API when dataset size or transfer cost exceeds what the
client can reasonably handle. See the
[shop page](../apps/storefront/src/routes/ShopPage/ShopPage.tsx) and
[pagination helper](../apps/storefront/src/features/cart/utils/cartUtils.ts).

When rendering or scrolling a large collection is expensive and users need a
continuous view, evaluate the existing `@portfolio/ui/virtualized` exports.
They use TanStack Virtual 3.14.26 and are already exercised in shared UI tests and
Storybook. Consumers declare the optional TanStack peer in their own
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
when items reorder or resize. Estimate row heights and measure variable
rows. The shared list attaches TanStack's `measureElement` with a
`data-index` to each rendered row. Check size changes after image loads,
viewport changes, and text wrapping. Tune overscan after checking fast
scrolls for gaps and excess DOM. Preserve list or table semantics, logical
positions, and keyboard access when rows unmount. Keep focus on a mounted
target, or scroll the target into view before moving focus. Verify selection,
focus, and screen-reader context after filtering or scrolling. See the
[shared list](../packages/ui/src/components/Virtualized/VirtualizedList/VirtualizedList.tsx),
[TanStack Virtual API](https://tanstack.com/virtual/latest/docs/api/virtualizer),
and [accessibility guidance](component-guidelines.md#interaction-and-accessibility).

## Network and processing

- Reuse storefront TanStack Query v5 cache entries and keys for equivalent
  requests. Choose freshness from product requirements and invalidate only
  affected keys. Use numbered or infinite queries when the API supports the
  corresponding pagination. Run independent reads concurrently and forward
  cancellation signals to the transport. See
  [State management](state-management.md#server-state),
  [API design](api-design.md#queries-and-request-lifetime), and
  [TanStack Query cancellation](https://tanstack.com/query/v5/docs/framework/react/guides/query-cancellation).
- The sanitiser transfers files directly through private storage and processes
  PDFs in background jobs. Retain uncached session reads, signed transfers,
  cancellation of obsolete waits, and resource limits. Keep the 20 MiB and
  40-page input caps, pixel budgets, and job concurrency constraints when
  evaluating renderer changes. Use non-sensitive files for measurements. See
  [Sanitiser API design](api-design.md#sanitiser) and the
  [runtime limits](../apps/sanitiser/README.md#limits-and-free-tier-expectations).

## Bundle optimization

Inspect production output, the route's actual Network requests, and their
initiators before changing dependencies or bundling. Compare raw emitted
sizes and compressed transfer bytes using the same encoding. Review which
chunks are needed on cold entry, which are reused on warm navigation, and
what scripts cost to parse and execute. If the largest sources are unclear,
inspect a local bundle module report or source map with a compatible analyzer.

Tree shaking prunes unused exports when the bundler can determine they are
safe to drop. Code splitting defers when reachable code is downloaded and
executed. Prefer ESM and supported selective imports, including the shared
UI's public subpaths, and check the emitted result. Preserve intentional CSS
side effects and keep compatibility polyfills only where the supported browsers
need them. Inspect the lockfile for duplicate large dependencies and prefer
an existing small helper to a heavy dependency for a trivial operation. See
[Coding standards](coding-standards.md#dependencies-and-review) and the
[UI package manifest](../packages/ui/package.json).

The [portfolio](../apps/portfolio/vite.config.js) and
[storefront](../apps/storefront/vite.config.js) use Vite 8.3.6 and its default
chunking. Vite 8 uses Rolldown. Custom output settings use
`build.rolldownOptions`, including `output.codeSplitting`. Older
`build.rollupOptions` is a deprecated alias. Keep automatic grouping until a
trace shows a concrete caching or loading benefit from changing it. Verify
the installed configuration surface and compare entry, deferred, and shared
chunks after any experiment. See the [lockfile](../package-lock.json),
[Vite 8 migration guide](https://vite.dev/guide/migration),
[Vite build options](https://vite.dev/config/build-options), and
[Rolldown chunk options](https://rolldown.rs/reference/OutputOptions.codeSplitting).

## Core Web Vitals

Google's **good** thresholds are evaluated at the 75th percentile of page
visits, segmented by mobile and desktop where data is available. Use these
as field targets. See [Web Vitals](https://web.dev/articles/vitals).

| Metric                          | Measures                                                                              | Good     | Where to investigate                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------- |
| Largest Contentful Paint (LCP)  | Time from navigation to painting the largest eligible in-viewport image or text block | ≤ 2.5 s  | Identify the element and break down server response, resource discovery, transfer, and render delay. |
| Interaction to Next Paint (INP) | Latency of a near-worst qualifying interaction during the visit                       | ≤ 200 ms | Reproduce the slow interaction and inspect input delay, event-handler work, and presentation delay.  |
| Cumulative Layout Shift (CLS)   | Unexpected layout movement in the largest shift burst                                 | ≤ 0.1    | Inspect shift clusters for late assets, font swaps, inserted content, and unstable fallbacks.        |

PageSpeed Insights combines Lighthouse lab diagnostics with Chrome UX Report
field data for eligible public URLs. Check whether the field sample applies
to the URL or only its origin and use the reported collection window. Lab
traces describe a controlled run. Lighthouse Total Blocking Time helps
diagnose main-thread congestion during loading. Use a traced interaction
to investigate INP and field data to assess its percentile. See
[PageSpeed Insights](https://developers.google.com/speed/docs/insights/v5/about),
[Total Blocking Time](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time),
and [INP diagnostics](https://web.dev/articles/optimize-inp).

## Measuring changes

1. Choose the route, interaction, and success metric. Use the portfolio's
   first view, storefront catalog load and filter, or sanitiser review flow
   with a representative non-sensitive PDF. Record the baseline commit.
2. Build the baseline and candidate with the same lockfile unless the change
   targets dependencies. Use the same browser version, device or viewport,
   CPU and network settings, fixtures, cache state, and deployment base.
   Preview the Vite production outputs or start the sanitiser's production
   build with the required services. Use equivalent data for live service
   measurements. See [build and preview scripts](../README.md#checks-and-builds)
   and [release checks](testing-strategy.md#release-checks).
3. Capture repeated cold-load and warm-navigation runs separately. Use
   Chrome DevTools Performance and Network for browser tasks, waterfalls,
   layout, and paint. Use Lighthouse for repeatable load diagnostics. Use
   React DevTools Profiler to identify components and update sources. If a
   production React build omits profiling, use a separate profiling build or
   development trace for attribution and recheck overall timing on the
   normal production build. See
   [Chrome Performance](https://developer.chrome.com/docs/devtools/performance/overview)
   and [React Profiler](https://react.dev/reference/react/Profiler).
4. Report the route, commits, conditions, run count, median and spread, and
   before-and-after metrics with traces where appropriate. Reproduce a
   regression before acting when the change is within normal run variation.
   Check accessibility, layout, fallbacks, and user-visible behavior on
   affected devices. See [Testing strategy](testing-strategy.md#frontend-validation).

The repository has Vitest behavior checks and shared UI stories. Its CI
builds the apps. It currently has no configured bundle analyzer, Lighthouse
audit, performance budget gate, or real-user monitoring. Consider real-user
monitoring only where field coverage and a recurring decision justify the
cost. Agree on route labels, sample volume, device breakdown, and privacy
before collecting data. Keep document contents, signed URLs, and session
identifiers out of telemetry. See [CI](../.github/workflows/ci.yml) and
[Security](security.md#sanitiser-session-and-file-ownership).

## Performance budgets

Once a route has a repeatable baseline, set limits from its use case and
supported device and network conditions. Specify the journey, metric, units,
and cache state. For example, use compressed initial JavaScript for a
portfolio entry, input-to-paint time for a catalog filter, and preview wait
for a representative sanitiser document. Use field Web Vitals where there
is adequate coverage. Set thresholds per route with a margin for measured
variation. Keep emitted build bytes and actual network transfer budgets
distinct.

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

## Current findings and incremental adoption

The following order reflects the strength of the source evidence and the
likely impact on common paths. Source inspection confirms the patterns.
Their runtime impact and the ranking after profiling remain open.

| Priority | Confirmed source pattern                                                                                                                                        | Proposed check and follow-up                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1        | The storefront loads one full demo response into a client-side catalog and rendered product images load eagerly. (Signal forwarding for obsolete reads is now implemented.)                                                                                   | Trace a cold catalog load and filtering on mobile. Defer images below the fold if they compete with critical content. Consider server pagination only if payload growth and the API contract justify it. [Catalog hook](../apps/storefront/src/features/cart/hooks/useCartCatalog.ts), [adapter](../apps/storefront/src/features/cart/api/cartApi.ts), [product card](../apps/storefront/src/features/cart/components/ProductCard.tsx)                                                    |
| 2        | The sanitiser mounts all filtered finding rows, and a change in search reruns the summary.                                                                                                                                                                     | Profile typing and scrolling with a dense representative document. Separate search computation from DOM cost in the trace. Window rows only if it helps and selection and focus stay correct. [Review step](../apps/sanitiser/src/features/workflow/components/review-step.tsx), [findings panel](../apps/sanitiser/src/features/workflow/components/review-findings-panel.tsx)                                                                                                   |
| 3        | Vite route imports and sanitiser client workflow step imports are static.                                                                                                                                                                                     | Inspect entry and transition costs before splitting. Keep primary pages eager if that serves the entry path. Defer secondary paths only where the saved startup work exceeds first-use delay. [Portfolio router](../apps/portfolio/src/app/router/index.tsx), [storefront app](../apps/storefront/src/app/App.tsx), [sanitiser workflow](../apps/sanitiser/src/features/workflow/components/sanitiser-workflow.tsx)                                                               |
| 4        | Cart summaries scan the catalog to index products on cart or catalog updates. (Mutable stock mirroring and `useEffect` synchronization have been removed.)                                                                                                    | Profile cart updates on realistic data and optimize summary indexing only if it dominates a measured interaction. [Shop page](../apps/storefront/src/routes/ShopPage/ShopPage.tsx), [cart workflow](../apps/storefront/src/features/cart/hooks/useCartWorkflow.ts), [cart summary](../apps/storefront/src/features/cart/utils/cartUtils.ts), [state ownership](state-management.md#storefront)                                                                                           |

Adopt improvements in the owning feature, route, or shared package and retain
existing public contracts, mobile layouts, keyboard behavior, and reduced
motion. Use the installed tools first. Budget values, monitored routes,
field collection, and compiler adoption remain future decisions that depend
on baseline evidence. The eager entry paths and local pagination can remain
where measurements support them. See [Feature structure](feature-structure.md)
and [Architecture](architecture.md#exceptions-and-incremental-adoption).
