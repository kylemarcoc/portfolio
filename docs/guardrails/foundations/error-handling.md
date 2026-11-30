# React Error Handling Guardrails

## Scope and ownership

Error handling owns the cross-cutting sanitized error contract (`code`, safe `message`, `{ cause }`), React `ErrorBoundary` mechanics and recovery, async and event failure propagation, explicit cancellation vs. failure distinction, guarded stale-chunk recovery, and honest pending, empty, error, and retry UI states.

Non-overlapping rules live in sibling docs and skills: [Maintain quality](../../../RULES.md#maintain-quality) owns general clean-code and explicit failure rules; [React Production Debugging](../../../.agents/skills/react-web-production-debugging/SKILL.md) owns live incident triage, release/log correlation, and source-map debugging; [Release & Deployment](release-and-deployment.md) owns asset retention across rolling deploys, `no-cache` entrypoints, release stamping, and source-map upload/exposure; [Security](security.md) owns trust boundaries and credential/session redaction; [Accessibility](accessibility.md) owns `role="alert"`, `aria-invalid`, and `aria-describedby` announcement semantics; [TypeScript](../framework-agnostic/typescript.md) owns `useUnknownInCatchVariables` and narrowing `unknown`; and [React](../react-libraries/react.md) and [React Hook Form](../react-libraries/react-hook-form.md) (alongside [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md) when external HTTP/cache libraries are used) own component/suspense composition, retry, and form error mechanics.

## Guardrails

### Do

- **Scope Error Boundaries to routes and features with `resetKeys` and recovery UI:** React still requires a class `Component` for `getDerivedStateFromError`/`componentDidCatch`, so isolate the wrapper once in `shared/ui/ErrorBoundary.tsx` (or use `react-error-boundary` if preferred), compare `resetKeys` element-wise with `Object.is` in `componentDidUpdate`, and pass an `onError` reporting hook.
- **Handle event-handler and async callback errors explicitly:** wrap async handlers in `try/catch` (or `.catch`) and route failures into visible error state, because Error Boundaries only catch render, lifecycle, and constructor errors.
- **Wire React 19 root and global error hooks in `app/`:** configure `createRoot` `onCaughtError`, `onUncaughtError`, and `onRecoverableError` callbacks alongside `window` `'error'` and `'unhandledrejection'` listeners (skipping intentional cancellations) so unexpected failures outside local boundaries still reach sanitized telemetry and recovery paths.
- **Distinguish explicit cancellations from real failures:** check for `AbortError` (`DOMException` / `Error`) or `axios.isCancel` (`ERR_CANCELED`) so only intentional aborts exit quietly without surfacing an error or logging a defect.
- **Normalize caught `unknown` errors at boundaries:** map failures into a typed `AppError` (or transport error such as `HttpClientError`) carrying a stable `code` and storing the sanitized user-facing string in `message`, while preserving raw details via `{ cause }` for internal diagnostics and telemetry.
- **Render explicit, distinguishable failure and recovery states:** follow [UI Craft](ui-craft.md#do) for general loading and empty UI anatomy while keeping error and retry states distinct, preserving visible stale data during background refresh failures, and keeping unsaved form edits intact when a save fails.
- **Guard post-deploy stale-chunk recovery:** verify the failure is actually a chunk/dynamic-import load error (`ChunkLoadError`, `vite:preloadError`, or dynamic-import fetch failure), gate automatic reloads behind a one-time `sessionStorage` flag inside `try/catch`, and fall back to a manual reload prompt if recovery already ran or storage is blocked.
- **Emit structured, sanitized boundary diagnostics:** include route or feature context, normalized error code, and build/release identifier when configured.

### Don't

- **Never leave empty `catch {}` blocks or silent fallback masking** (such as `catch { return [] }`, `?? []`, or mock defaults) that disguise authoritative/server data or API parse failures as empty data; explicit safe fallbacks to defaults belong only on untrusted URL search params ([Routing & URL State](routing-and-url-state.md)) or invalid/corrupt local browser storage ([Zod](../framework-agnostic/zod.md)).
- **Never rely solely on a single sticky root-only Error Boundary** without route or feature isolation and a reset or retry path.
- **Never ignore unhandled promise rejections** in event handlers, effects, or awaited async callbacks.
- **Never expose unnormalized raw `error.message`, stack traces, internal URLs/hostnames, tokens, cookies, or PII** in UI alerts or public telemetry.
- **Never call `window.location.reload()` unconditionally** on dynamic-import or chunk-load errors.
- **Never stack conflicting retry loops** across transport and query layers, especially on non-idempotent mutations.

## Minimal patterns

### Typed `AppError` normalization with `{ cause }` and cancellation guard

```ts
export type AppErrorCode =
  'NETWORK' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION' | 'UNKNOWN';

// Transport subclasses (such as HttpClientError) share this sanitized
// `message` + `{ cause }` contract so UI boundaries can render `error.message` safely.
export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
  }
}

export function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException || error instanceof Error) {
    if (error.name === 'AbortError' || error.name === 'CanceledError') {
      return true;
    }
  }
  return (
    typeof error === 'object' && error !== null && 'code' in error && error.code === 'ERR_CANCELED'
  );
}

export function toAppError(
  error: unknown,
  fallbackMessage = 'Something went wrong. Please try again.',
): AppError {
  if (error instanceof AppError) {
    return error;
  }
  return new AppError('UNKNOWN', fallbackMessage, { cause: error });
}
```

### Reusable `ErrorBoundary` with `Object.is` `resetKeys` and recovery

```tsx
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  resetKeys?: readonly unknown[];
  onError?: (error: Error, info: ErrorInfo) => void;
  fallback?: (args: { reset: () => void }) => ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

function haveResetKeysChanged(
  prev: readonly unknown[] = [],
  next: readonly unknown[] = [],
): boolean {
  if (prev.length !== next.length) {
    return true;
  }
  return prev.some((item, index) => !Object.is(item, next[index]));
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && haveResetKeysChanged(prevProps.resetKeys, this.props.resetKeys)) {
      this.reset();
    }
  }

  private readonly reset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }
    if (this.props.fallback) {
      return this.props.fallback({ reset: this.reset });
    }
    return (
      <div role="alert" className="rounded-md border p-4">
        <p className="font-medium">This section could not be displayed.</p>
        <button type="button" onClick={this.reset} className="mt-2 underline">
          Try again
        </button>
      </div>
    );
  }
}
```

### Guarded one-time stale-chunk recovery

```ts
const DEFAULT_CHUNK_RELOAD_KEY = 'app:chunk-reload-attempted';

export function isChunkLoadError(error: unknown): boolean {
  if (
    typeof Event !== 'undefined' &&
    error instanceof Event &&
    error.type === 'vite:preloadError'
  ) {
    return true;
  }
  if (!(error instanceof Error)) {
    return false;
  }
  if (error.name === 'ChunkLoadError') {
    return true;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes('failed to fetch dynamically imported module') ||
    message.includes('importing a module script failed') ||
    message.includes('loading chunk') ||
    message.includes('loading css chunk')
  );
}

export function clearChunkReloadGuard(storageKey = DEFAULT_CHUNK_RELOAD_KEY): void {
  try {
    window.sessionStorage.removeItem(storageKey);
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
}

export function reloadOnceOnChunkError(
  error: unknown,
  storageKey = DEFAULT_CHUNK_RELOAD_KEY,
): boolean {
  if (!isChunkLoadError(error)) {
    return false;
  }
  try {
    // Key by release ID (e.g. `app:chunk-reload:${RELEASE_ID}`) or call clearChunkReloadGuard() on healthy boot
    // so long-lived tabs can recover across subsequent deploys.
    if (window.sessionStorage.getItem(storageKey) === '1') {
      return false;
    }
    window.sessionStorage.setItem(storageKey, '1');
    window.location.reload();
    return true;
  } catch {
    // Storage disabled or restricted: avoid reload loops and show manual reload UI.
    return false;
  }
}
```

## Verification and references

- Exercise error and recovery paths in component/integration tests (Vitest + Testing Library + MSW) and critical journeys (Playwright), confirm `role="alert"` and preserved user state on failure, and verify stale-chunk fallback in a production preview.
- Skill and sibling references: [React Production Debugging](../../../.agents/skills/react-web-production-debugging/SKILL.md), [Release & Deployment](release-and-deployment.md), [Maintain quality](../../../RULES.md#maintain-quality), [Security](security.md), [Accessibility](accessibility.md), [Routing & URL State](routing-and-url-state.md), [Testing](testing.md), [React](../react-libraries/react.md), [React Hook Form](../react-libraries/react-hook-form.md), [Zod](../framework-agnostic/zod.md), [TypeScript](../framework-agnostic/typescript.md), [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md).
- Maintainer docs: [React Error Boundaries](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary), [MDN Error cause](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause), [MDN AbortSignal](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal).
