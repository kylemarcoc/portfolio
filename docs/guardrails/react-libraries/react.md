# React Guardrails

## Scope and ownership

React owns component composition, pure UI rendering, local ephemeral interaction state (`useState`, `useReducer`), reusable stateful or external-sync behavior in `use*` custom hooks, DOM synchronization via effects, and declarative suspense boundaries. Adjacent domains belong to sibling guardrails: [Error Handling](../foundations/error-handling.md) (boundaries and recovery), [Performance](../foundations/performance.md) (splitting, CLS, profiling), [Architecture](../foundations/architecture.md) (barrels and module boundaries), [TypeScript](../framework-agnostic/typescript.md) (React types and deprecation lint), [Accessibility](../foundations/accessibility.md) (semantic controls), [Security](../foundations/security.md) (XSS/DOM sinks), [UI Craft](../foundations/ui-craft.md) (state anatomy and restraint), [React Hook Form](react-hook-form.md), and [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md) for dedicated store/cache layers when used.

## Guardrails

### Do

- **Keep rendering pure and data immutable.** Compute derived values (filtered lists, totals, flags) directly during render from props and state.
- **Follow the Rules of Hooks strictly and pair React 19 `use()` with stable promises.** Call hooks unconditionally at the top level of components or `use*` custom hooks, keep `eslint-plugin-react-hooks` enabled, never construct a new `Promise` inside render when passing to `use(promise)` (unwrap cached, loader, or Server Component promises), and wrap async `use()` boundaries in `<Suspense>` + `<ErrorBoundary>`.
- **Extract focused `use*` custom hooks around one coherent stateful or external-sync behavior.** Reserve the `use*` prefix strictly for functions that call React hooks (keep pure non-hook helpers as plain `.ts` functions); remember custom hooks share stateful logic rather than state itself; prefer `useSyncExternalStore` (with a deterministic `getServerSnapshot` fallback for SSR) over manual `useState` + `useEffect` listeners when reading external browser or store state (`navigator.onLine`, `matchMedia`); keep effectful hooks resilient to inline caller callbacks (`useEffectEvent` on React 19.2+, or an effect-synced callback `useRef` on earlier React versions) without suppressing `react-hooks/exhaustive-deps`; return narrow state/handler contracts from `.ts` files rather than JSX; and verify non-trivial hook transitions with colocated `renderHook` or consumer component tests.
- **Put user-triggered side effects in event handlers.** Reserve `useEffect` strictly for synchronizing with external systems (subscriptions, timers, non-React DOM APIs), with complete dependency arrays and cleanup functions that pass `<StrictMode>` double-invocation.
- **Guard async effects and clean up effect resources.** For async `useEffect` work outside dedicated query or transport layers ([State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md)), guard against out-of-order responses with both `AbortController` and a cleanup `cancelled` flag; use functional `setState((prev) => ...)` under concurrent updates; and clean up WebSockets/`EventSource` plus general browser observers, timers, listeners, and object URLs per [Performance](../foundations/performance.md).
- **Keep state near consumers and preserve SSR hydration determinism:** lift state only when sibling coordination requires it, use lazy state initializers (`useState(() => computeInitial())`) for expensive startup work (such as reading `localStorage`), avoid nondeterministic (`Date.now()`, `Math.random()`) or browser-only (`typeof window`, `localStorage`, unpinned locale/timezone) branching during initial SSR render, use `useId()` for unique accessible label/`aria-describedby` IDs, and use `useTransition` / `useDeferredValue` to keep typing/clicks responsive during heavy local filtering.
- **Use stable domain identifiers as list `key`s** (`item.id`), and copy before sorting or mutating arrays (`toSorted()` on ES2023+ targets or `[...items].sort(...)` for older `tsconfig` libs).
- **Pass `ref` as a standard prop in React 19+ and return cleanup functions from callback refs** (`ref={(node) => { ...; return () => cleanup(); }}`) when attaching imperative DOM observers.

### Don't

- **Never use legacy React 19+ runtime patterns when modern replacements exist:** avoid `forwardRef` (pass `ref` as a regular prop) and legacy class lifecycle or string-ref APIs (an isolated `ErrorBoundary` class wrapper in [Error Handling](../foundations/error-handling.md) is the sole exception); follow [TypeScript](../framework-agnostic/typescript.md) for deprecated `@types/react` aliases and ESLint enforcement.
- **Never define a component inside another component's render body or inside hooks**—it creates a new component identity every render, remounting the subtree and destroying input focus and local state.
- **Never write lifecycle-mimicking `useMount` / `useUnmount` / `useUpdateEffect` hooks** (which hide dependencies from `eslint-plugin-react-hooks` and fail `<StrictMode>` remounts), **fake hook-free `use*` utilities, or wide "god hooks"** that force unnecessary consumer re-renders.
- **Never mirror props or state into `useEffect` + `setState`** (redundant render pass, stale-state bugs).
- **Never use array indices as `key`s** on lists that can be filtered, reordered, inserted into, or deleted from.
- **Never mutate props, state objects, or arrays in place** (`items.push(...)` or `items.sort()` directly on state—copy first with `toSorted()` or `[...items]`).

## Minimal patterns

### Derive during render instead of syncing in `useEffect`

```tsx
// Bad: redundant state + effect sync
// const [visibleItems, setVisibleItems] = useState(items);
// useEffect(() => { setVisibleItems(items.filter(...)); }, [items, query]);

// Good: pure render derivation
interface TaskListProps {
  items: readonly { id: string; title: string; done: boolean }[];
  query: string;
}

export function TaskList({ items, query }: TaskListProps) {
  const normalized = query.trim().toLowerCase();
  const visibleItems = normalized
    ? items.filter((item) => item.title.toLowerCase().includes(normalized))
    : items;

  return (
    <ul>
      {visibleItems.map((item) => (
        <li key={item.id}>{item.title}</li>
      ))}
    </ul>
  );
}
```

### React 19 `ref` prop

```tsx
import type { Ref } from 'react';

interface FocusInputProps {
  ref?: Ref<HTMLInputElement>;
  label: string;
}

export function FocusInput({ ref, label }: FocusInputProps) {
  return (
    <label>
      <span>{label}</span>
      <input ref={ref} type="text" />
    </label>
  );
}
```

### Focused custom hooks (`useSyncExternalStore` and fresh callback refs)

```ts
import { useEffect, useRef, useSyncExternalStore } from 'react';

function subscribeOnline(onStoreChange: () => void) {
  window.addEventListener('online', onStoreChange);
  window.addEventListener('offline', onStoreChange);
  return () => {
    window.removeEventListener('online', onStoreChange);
    window.removeEventListener('offline', onStoreChange);
  };
}

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true, // Deterministic SSR / hydration snapshot
  );
}

// On React 19.2+, prefer `const handleEscape = useEffectEvent(onEscape);`
// On earlier React versions, sync the latest callback ref in an effect (never during render):
export function useWindowEscape(onEscape: () => void, enabled = true): void {
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onEscapeRef.current();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled]);
}
```

### Guarded async `useEffect` with `AbortController` and `React.lazy` recovery

```tsx
import { lazy, Suspense, useEffect, useState } from 'react';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { AppError } from '../errors/appError';
import { parseMetricsPayload } from '../schemas/metricsSchema';

const HeavyChart = lazy(() => import('./HeavyChart'));

// Only for external async resources outside your query layer; use TanStack Query / RTK Query for standard server reads.
export function MetricsPanel({ endpoint }: { endpoint: string }) {
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [ticks, setTicks] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function load() {
      setStatus('loading');
      try {
        const res = await fetch(endpoint, { signal: controller.signal });
        if (!res.ok) {
          throw new AppError('UNKNOWN', 'Unable to load metrics. Please try again.');
        }
        const payload: unknown = await res.json();
        const metrics = parseMetricsPayload(payload); // Boundary Zod safeParse -> AppError('VALIDATION') on mismatch
        if (!cancelled) {
          setTicks(metrics.ticks);
          setStatus('ready');
        }
      } catch (err) {
        if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError'))
          return;
        if (!cancelled) setStatus('error');
      }
    }

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [endpoint]);

  if (status === 'error') return <p role="alert">Unable to load metrics.</p>;

  return (
    <ErrorBoundary resetKeys={[endpoint]}>
      <Suspense
        fallback={
          <div className="h-48 w-full animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
        }
      >
        <HeavyChart refreshCount={ticks} />
      </Suspense>
    </ErrorBoundary>
  );
}
```

## Verification and references

- Run ESLint with `eslint-plugin-react-hooks` enabled and exercise UI interactions under `<StrictMode>` in development.
- Profile slow renders with React DevTools Profiler or `<Profiler>` before memoizing or virtualizing.
- Skill and sibling references: [Architecture](../foundations/architecture.md), [Routing & URL State](../foundations/routing-and-url-state.md), [Security](../foundations/security.md), [Performance](../foundations/performance.md), [Accessibility](../foundations/accessibility.md), [UI Craft](../foundations/ui-craft.md), [Testing](../foundations/testing.md), [Error Handling](../foundations/error-handling.md), [TypeScript](../framework-agnostic/typescript.md), [React Hook Form](react-hook-form.md), [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md), [React, Hooks, and Tailwind CSS](../../../.agents/skills/react-web-engineering/references/react-and-tailwind.md), [React Web Performance](../../../.agents/skills/react-web-performance/SKILL.md), [React Web Accessibility](../../../.agents/skills/react-web-accessibility/SKILL.md), [React Web Security](../../../.agents/skills/react-web-security/SKILL.md).
- Maintainer docs: [Rules of React](https://react.dev/reference/rules), [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks), [Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks), [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect), [React Compiler](https://react.dev/learn/react-compiler/introduction).
