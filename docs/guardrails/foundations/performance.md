# React Performance Guardrails

## Scope and ownership

Performance owns preventive browser, asset, font, layout-stability (`CLS`), main-thread/animation (`INP`), bundle/third-party script, network-waterfall, and resource-cleanup defaults, plus anti-premature-optimization discipline.

Library-specific enforcement remains in sibling guardrails ([React](../react-libraries/react.md), [Architecture](architecture.md), [Tailwind CSS](../framework-agnostic/tailwind-css.md), and [React Hook Form](../react-libraries/react-hook-form.md)). For measured investigation, profiling, and regression diagnosis, follow [React Web Performance](../../../.agents/skills/react-web-performance/SKILL.md) and [Web Vitals and profiling](../../../.agents/skills/react-web-performance/references/measurement.md).

## Guardrails

### Do

- **Measure in production builds before optimizing:** establish a reproducible baseline with Chrome DevTools, React DevTools Profiler / `<Profiler>`, Lighthouse, or `web-vitals` (targeting 75th-percentile `LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.1`), and check whether React Compiler is enabled before adding manual `React.memo`, `useMemo`, `useCallback`, list virtualization, or extra cache layers.
- **Prioritize above-the-fold LCP media and lazy-load below the fold:** keep LCP hero images eager (`fetchPriority="high"` in JSX / `fetchpriority="high"` in HTML) with explicit `width`/`height` (or `aspect-ratio`), responsive `srcSet`/`sizes`, and modern formats (AVIF/WebP); reserve `loading="lazy"` and `decoding="async"` for below-the-fold media.
- **Protect layout stability (`CLS <= 0.1`) and font loading:** give media, embeds, and loading skeletons explicit dimensions or `aspect-*` utilities ([Tailwind CSS](../framework-agnostic/tailwind-css.md)), load web fonts with `font-display: swap` (or `optional`) and subset/self-host where feasible, and reserve space for dynamic banners or status bars so late content never shifts settled UI.
- **Protect interaction responsiveness (`INP <= 200 ms`) and the main thread:** animate compositor-only properties (`transform`, `opacity`) with `motion-reduce:` support rather than layout-triggering properties (`width`, `height`, `top`, `left`, `margin`); avoid forced synchronous layout thrashing (interleaving DOM geometry reads and style writes in loops); and keep event handlers lean—use `useTransition`/`useDeferredValue`, chunked work, or Web Workers when profiling shows heavy local computation.
- **Keep bundles lean, tree-shakeable, and intentionally split:** code-split heavy routes, charts, editors, and large modals via `React.lazy` + `<Suspense>` inside a route or feature Error Boundary ([Error Handling](error-handling.md), [React](../react-libraries/react.md)), avoid mega-barrels ([Architecture](architecture.md)) and monolithic non-tree-shakeable imports, inspect `vite build` output when adding dependencies, and load non-critical third-party scripts (analytics, chat, embeds) with `defer`/`async` or delay until idle or interaction.
- **Avoid accidental network waterfalls and preserve HTTP asset caching:** parallelize independent async work (`Promise.all`, `useQueries` / `useSuspenseQueries` when TanStack Query is used) instead of sequential `await` chains, avoid nested fetch-on-render chains where route loaders or prefetches can start earlier, and serve hashed static assets as `immutable` while keeping `index.html` non-immutable (`no-cache`; see [Release & Deployment](release-and-deployment.md)).
- **Clean up long-lived browser resources:** disconnect `IntersectionObserver`/`ResizeObserver`/`MutationObserver`, remove event listeners, clear timers, abort in-flight requests, and revoke `URL.createObjectURL` handles on unmount or teardown.

### Don't

- **Never add speculative `React.memo`, `useMemo`, `useCallback`, list virtualization, or extra cache layers** without a measured bottleneck—and never add manual memoization blindly when React Compiler is enabled.
- **Never apply `loading="lazy"` to above-the-fold LCP hero images** or ship unsized images, embeds, or skeletons that cause layout shifts as they load.
- **Never animate layout-triggering CSS properties** (`width`, `height`, `top`, `left`, `margin`, `padding`) or interleave DOM layout reads (`offsetHeight`, `getBoundingClientRect`) with writes inside loops.
- **Never chain independent `await` requests sequentially** when `Promise.all` or parallel query hooks can run them concurrently.
- **Never import monolithic un-tree-shakeable packages or mega-barrels**, over-split tiny leaf components into excessive micro-chunks, or load render-blocking third-party scripts synchronously in `<head>`.
- **Never treat development-mode timings as production performance evidence** (dev servers, `<StrictMode>` double-invocations, and unminified bundles distort metrics).
- **Never leave observers, timers, listeners, or object URLs uncleaned** across unmounts or route transitions.

## Minimal patterns

### LCP hero image vs. below-the-fold lazy media

```tsx
export function MediaShowcase() {
  return (
    <>
      <img
        src="/images/hero.webp"
        srcSet="/images/hero-800.webp 800w, /images/hero-1600.webp 1600w"
        sizes="(min-width: 1024px) 1024px, 100vw"
        alt="Workspace overview"
        width={1600}
        height={900}
        // `fetchPriority` requires React 19+ / `@types/react >= 18.3`
        fetchPriority="high"
        className="aspect-video w-full rounded-lg object-cover"
      />

      <img
        src="/images/feature-detail.webp"
        alt="Detailed report preview"
        width={800}
        height={450}
        loading="lazy"
        decoding="async"
        className="aspect-video w-full rounded-lg object-cover"
      />
    </>
  );
}
```

### Parallel independent fetches with `AbortSignal`

```ts
import { AppError } from '../errors/appError';
import { parseAccountSummary, parseMetricsSummary } from '../schemas/dashboardSchema';

// Avoid serial waterfalls (const a = await fetchA(); const b = await fetchB();) for independent reads.
export async function loadDashboardSummary(signal: AbortSignal) {
  const [accountRes, metricsRes] = await Promise.all([
    fetch('/api/account', { signal }),
    fetch('/api/metrics', { signal }),
  ]);

  if (!accountRes.ok || !metricsRes.ok) {
    throw new AppError('UNKNOWN', 'Unable to load dashboard summary. Please try again.');
  }

  const [accountJson, metricsJson]: [unknown, unknown] = await Promise.all([
    accountRes.json(),
    metricsRes.json(),
  ]);
  return {
    account: parseAccountSummary(accountJson),
    metrics: parseMetricsSummary(metricsJson),
  };
}
```

### Compositor-only transition with reduced motion

```tsx
import type { ReactNode } from 'react';

export function DrawerPanel({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <aside
      aria-hidden={!open}
      // Boolean `inert={!open}` requires React 19+ (on React 18, pass `inert={open ? undefined : ''}`).
      inert={!open}
      className={`fixed inset-y-0 right-0 w-80 bg-white shadow-lg transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none ${
        open ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-full opacity-0'
      }`}
    >
      {children}
    </aside>
  );
}
```

## Verification and references

- Inspect `vite build` chunk output when adding dependencies or changing code-splitting, and verify Core Web Vitals (`LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.1`) in production builds with Chrome DevTools Performance/Network and React DevTools Profiler.
- Skill and sibling references: [React Web Performance](../../../.agents/skills/react-web-performance/SKILL.md), [Web Vitals and profiling](../../../.agents/skills/react-web-performance/references/measurement.md), [Architecture](architecture.md), [Error Handling](error-handling.md), [Release & Deployment](release-and-deployment.md), [UI Craft](ui-craft.md), [React](../react-libraries/react.md), [Tailwind CSS](../framework-agnostic/tailwind-css.md), [React Hook Form](../react-libraries/react-hook-form.md).
- Maintainer and standards docs: [Web Vitals](https://web.dev/articles/vitals), [Optimize LCP](https://web.dev/articles/optimize-lcp), [Optimize INP](https://web.dev/articles/optimize-inp), [Optimize CLS](https://web.dev/articles/optimize-cls), [MDN CSS animations performance](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/CSS_JavaScript_animation_performance), [React Compiler](https://react.dev/learn/react-compiler/introduction).
