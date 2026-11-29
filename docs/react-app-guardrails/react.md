# React Guardrails

## Scope and ownership

React owns component composition, pure UI rendering, local ephemeral interaction state (`useState`, `useReducer`), reusable stateful or external-sync behavior in `use*` custom hooks, DOM synchronization via effects, and declarative error/suspense boundaries. It must **not** own remote server caching or multi-feature global stores when dedicated layers apply ([State, requests, and forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md)), or complex form draft orchestration ([React Hook Form](react-hook-form.md)).

## Guardrails

### Do

- **Keep rendering pure and data immutable.** Compute derived values (filtered lists, totals, flags) directly during render from props and state.
- **Follow the Rules of Hooks strictly.** Call hooks unconditionally at the top level of components or `use*` custom hooks, keep `eslint-plugin-react-hooks` enabled, and follow version-matched rules for React 19 `use()`.
- **Extract focused `use*` custom hooks around one coherent stateful or external-sync behavior.** Reserve the `use*` prefix strictly for functions that call React hooks (keep pure non-hook helpers as plain `.ts` functions); remember custom hooks share stateful logic rather than state itself; prefer `useSyncExternalStore` (with a deterministic `getServerSnapshot` fallback for SSR) over manual `useState` + `useEffect` listeners when reading external browser or store state (`navigator.onLine`, `matchMedia`); keep effectful hooks resilient to inline caller callbacks (`useEffectEvent` on React 19.2+, or an effect-synced callback `useRef` on earlier React versions) without suppressing `react-hooks/exhaustive-deps`; return narrow state/handler contracts from `.ts` files rather than JSX; and verify non-trivial hook transitions with colocated `renderHook` or consumer component tests.
- **Put user-triggered side effects in event handlers.** Reserve `useEffect` strictly for synchronizing with external systems (subscriptions, timers, non-React DOM APIs), with complete dependency arrays and cleanup functions that pass `<StrictMode>` double-invocation.
- **Guard async effects and clean up every external resource.** For async `useEffect` work outside dedicated query or transport layers ([State, requests, and forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md)), guard against out-of-order responses with both `AbortController` and a cleanup `cancelled` flag; use functional `setState((prev) => ...)` under concurrent updates; and clean up timers, DOM listeners, WebSockets/`EventSource`, observers, and `URL.createObjectURL`.
- **Keep state near consumers** and lift only when sibling coordination requires it; use lazy state initializers (`useState(() => computeInitial())`) for expensive startup work (such as reading `localStorage`), `useId()` for unique accessible label/`aria-describedby` IDs in reusable components, and `useTransition` / `useDeferredValue` to keep typing/clicks responsive during heavy local filtering.
- **Use stable domain identifiers as list `key`s** (`item.id`), and copy before sorting or mutating arrays (`toSorted()` on ES2023+ targets or `[...items].sort(...)` for older `tsconfig` libs).
- **Pass `ref` as a standard prop in React 19+ and return cleanup functions from callback refs** (`ref={(node) => { ...; return () => cleanup(); }}`) when attaching imperative DOM observers; avoid legacy `forwardRef` in new React 19+ codebases.
- **Scope Error Boundaries to routes and features with recovery.** Isolate the class `Component` Error Boundary in one shared reusable wrapper supporting `resetKeys` (compared element-wise with `Object.is` in `componentDidUpdate` so inline array literals don't reset unconditionally) and a recovery/retry UI (do not rely solely on one sticky root-only boundary). Handle event-handler and async callback errors explicitly with `try/catch` (Error Boundaries do not catch them).
- **Code-split heavy routes, charts, editors, and large modals** using `React.lazy` + `<Suspense>` wrapped by an Error Boundary that handles post-deploy stale chunk failures safely (e.g., guarded one-time reload keyed in `sessionStorage` inside `try/catch`—never an infinite reload loop).
- **Protect layout stability and tree-shaking:** avoid giant barrel imports, give media and suspense/loading skeletons explicit dimensions or `aspect-ratio` to protect CLS (`<= 0.1`), and check whether React Compiler is enabled plus profile with React DevTools `<Profiler>` before adding manual memoization or list virtualization (preserving keyboard navigation when virtualizing).
- **Build honest, restraint-aware interfaces without dead UI:** reuse existing project design tokens/typography (or define a cohesive visual scale, palette, and `motion-reduce:` direction on greenfield screens without blanket bans on intentional gradients, shadows, blur, or brand color); keep at most one primary CTA emphasis per section or form; give every rendered `<button>` an explicit `type`, apply `tabular-nums` to aligned numeric values/tables, ensure flex/grid containers wrap cleanly without horizontal mobile overflow (`flex-wrap`, `min-w-0`), keep nesting flat (no card-in-card clutter), and remove any control or filter that does not perform real work ([React UI Review](../../.agents/skills/react-web-ui-review/SKILL.md)).

### Don't

- **Never use legacy React 19+ patterns when modern replacements exist:** avoid `forwardRef` (pass `ref` as a regular prop) and avoid deprecated React type aliases (`FormEvent`, `FormEventHandler`, `ElementRef`, `MutableRefObject`) or legacy class lifecycle/string-ref APIs—enforce via `@typescript-eslint/no-deprecated` and `no-restricted-imports` ([TypeScript](typescript.md)).
- **Never add unrequested AI-slop widgets, dead controls, or generic filler copy:** do not invent unrequested KPI summary strips, fake sparklines/charts, or decorative cards; never render `onClick={() => {}}`, `href="#"`, or non-working filter inputs; and never leave `Lorem ipsum`, `John Doe`, `Acme Corp`, marketing hype (`"Supercharge your workflow"`, `"Seamless"`), or gratuitous UI emojis unless domain-requested.
- **Never define a component inside another component's render body**—it creates a new component identity every render, remounting the subtree and destroying input focus and local state.
- **Never write lifecycle-mimicking `useMount` / `useUnmount` / `useUpdateEffect` hooks, fake `use*` helpers, "god hooks", or hooks that define components**—lifecycle wrappers hide reactive dependencies from `eslint-plugin-react-hooks` and fail `<StrictMode>` remounts, `use*` on hook-free utilities misleads lint rules and readers, wide kitchen-sink hooks trigger unnecessary consumer re-renders, and returning inline component functions from a hook remounts subtrees every render.
- **Never mirror props or state into `useEffect` + `setState`** (redundant render pass, stale-state bugs).
- **Never use array indices as `key`s** on lists that can be filtered, reordered, inserted into, or deleted from.
- **Never mutate props, state objects, or arrays in place** (`items.push(...)` or `items.sort()` directly on state—copy first with `toSorted()` or `[...items]`).
- **Never render untrusted HTML via `dangerouslySetInnerHTML`** without verified sanitization at the final render sink ([React Web Security](../../.agents/skills/react-web-security/SKILL.md)).
- **Never skip accessible semantics** by attaching `onClick` to a `<div>` or `<span>` instead of a native `<button>` or `<a href>` ([React Web Accessibility](../../.agents/skills/react-web-accessibility/SKILL.md)).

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
        if (!res.ok) throw new Error('Failed to load metrics');
        if (!cancelled) {
          setTicks((prev) => prev + 1);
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
- Skill references: [React, Hooks, and Tailwind CSS](../../.agents/skills/react-web-engineering/references/react-and-tailwind.md), [React Web Performance](../../.agents/skills/react-web-performance/SKILL.md), [React Web Accessibility](../../.agents/skills/react-web-accessibility/SKILL.md), [React Web Security](../../.agents/skills/react-web-security/SKILL.md).
- Maintainer docs: [Rules of React](https://react.dev/reference/rules), [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks), [Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks), [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect), [React Compiler](https://react.dev/learn/react-compiler/introduction).
