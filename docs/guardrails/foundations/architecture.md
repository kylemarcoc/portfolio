# React Architecture Guardrails

## Scope and ownership

Architecture owns directory topology, module and feature boundaries, one-way dependency direction, route composition versus domain vertical slices versus domain-agnostic shared code, barrel and path-alias discipline, client/server split, and graduation rules as an application scales. When extending an existing codebase, preserve its established folder layout, framework routing conventions, and workspace boundaries first ([AGENTS.md](../../../AGENTS.md#react-projects), [Project architecture](../../../.agents/skills/react-web-engineering/references/project-architecture.md)).

Non-overlapping rules live in sibling docs and skills: [Routing & URL State](routing-and-url-state.md) owns search-param parsing, history semantics, and route transition lifecycle; [Error Handling](error-handling.md) owns boundary recovery and stale-chunk reloads; [Performance](performance.md) owns lazy route splitting and fetch-waterfall prevention; [Security](security.md) owns Server Action authz, DTO sanitization, and trust boundaries; [TypeScript](../framework-agnostic/typescript.md) owns compiler strictness and `.ts`/`.tsx` extensions; [Zod](../framework-agnostic/zod.md) owns runtime boundary schemas; and [Project architecture](../../../.agents/skills/react-web-engineering/references/project-architecture.md) plus [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md) guide structural and state-layer trade-offs.

## Guardrails

### Do

- **Default multi-workflow React apps to Unidirectional Feature-First Vertical Slices (`app` / `routes` → `features` → `shared`):**
  - `src/app/` owns root providers (`QueryClientProvider`, store provider, top-level fallback boundary), router wiring, startup public env validation ([Zod](../framework-agnostic/zod.md)), and cross-feature logout/session-switch cleanup orchestration ([Security](security.md)).
  - `src/routes/` (or the framework's route directory) owns thin route entry shells: URL param and search-param parsing, `React.lazy` + `<Suspense>` + route `<ErrorBoundary resetKeys>`, page titles/landmarks, and composing one or more features.
  - `src/features/<feature>/` owns self-contained business capabilities (`components/`, `api/`, `queries/`, `schemas/`, `hooks/`, `stores/` as needed, with colocated `*.test.ts(x)`). Deleting `features/<feature>/` must remove that capability cleanly without leaving orphaned domain logic in global folders ([Standard folder locations](../../../.agents/skills/react-web-engineering/references/project-architecture.md#standard-folder-locations)).
  - `src/shared/` owns strictly domain-agnostic primitives and infrastructure (`shared/ui/`, `shared/api/`, `shared/config/`, `shared/lib/`, `shared/hooks/`, `shared/types/`). Promote code into `shared/` only after **Rule of Three** evidence proves genuine, domain-free reuse across independent features.
- **Enforce a strict one-way dependency DAG (`app` / `routes` → `features` → `shared`).** Lower layers must never import from higher layers (`shared/` never imports `features/`, `routes/`, or `app/`; `features/` never imports `routes/` or `app/`), and circular module dependencies (`A → B → A`) are forbidden.
- **Keep sibling features decoupled and compose upward in `routes/`.** A feature slice must not reach into another feature's internal folders (`features/billing` ↛ `features/inventory/*`). Coordinate sibling features in the owning route via props, render slots/`children`, or URL search params ([Routing & URL State](routing-and-url-state.md), [State and data ownership](../README.md#state-and-data-ownership)). When 3+ features genuinely share a core read model (such as authenticated `SessionUser`), expose a minimal read-only contract module—or graduate to an `entities/` layer in Feature-Sliced Design.
- **Keep routes and UI components free of raw transport and unvalidated boundary logic.** Place external transport calls in `api/` (e.g., native `fetch`, Realtime adapters, or `Axios` when used), server-cache modules in `queries/` when used ([State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md)), and runtime schemas in `schemas/` ([Zod](../framework-agnostic/zod.md)). Scope React Context providers to the narrowest subtree that needs them rather than stacking feature state providers in `app/`.
- **Keep `hooks/` scoped to stateful or effectful React composition—never pure helpers or disguised stores.** Place feature-specific `use*` hooks in `features/<feature>/hooks/` (colocated with `use*.test.ts`) and promote strictly domain-agnostic hooks (`useOnlineStatus.ts`, `useMediaQuery.ts`) to `shared/hooks/` per the `shared/` promotion criteria above. Keep pure functions that call zero React hooks in `lib/` (`formatCurrency.ts`, never `useFormatCurrency.ts`), dedicated server-cache or client-store modules in their owning layers when used ([State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md)), and JSX rendering in `components/*.tsx` ([React](../react-libraries/react.md), [TypeScript](../framework-agnostic/typescript.md)).
- **Follow consistent naming:** `kebab-case` for route and feature directories, `PascalCase` for component files (`ProfileForm.tsx`), `use*` for custom hooks (`useOnlineStatus.ts`), `.tsx` only when JSX is present ([TypeScript](../framework-agnostic/typescript.md)), `on*` for callback props, `handle*` for local handlers, and colocated tests matching their subject (`ProfileForm.test.tsx`).
- **Practice strict anti-barrel and path-alias discipline.** Configure one clear root alias (`@/*` → `./src/*` aligned across `tsconfig.json`, your bundler, and `vitest.config.ts`) for cross-layer imports while using short relative imports (`./*`, `../*`) inside the same feature slice—or preserve relative cross-layer paths when extending a project without `tsconfig.json` `paths` aliases. Avoid `index.ts` mega-barrels in `shared/` or internal feature subfolders (`shared/index.ts`, `shared/ui/index.ts`, `components/index.ts`), which bloat Vite cold starts, slow Vitest module transforms, hurt tree-shaking, and cause circular temporal-dead-zone (`ReferenceError`) failures. Import shared modules directly (`@/shared/ui/StatusBadge`); if a feature exposes `features/<feature>/index.ts`, export only route-facing entry symbols and never import that `index.ts` from inside the same feature.
- **Guard Server / Client boundaries in SSR and RSC frameworks.** When using React Server Components, SSR, or framework server functions, guard server-only modules (DB clients, private credentials, internal SDKs) with `import 'server-only'`, push `'use client'` directives down to interactive leaf components rather than wrapping full route layouts, pass only serializable props across Server → Client boundaries, and isolate client stores and query caches per request ([State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md)).
- **Right-size architecture and enforce graduation rules when scale changes:**
  - _Small single-workflow apps (1–3 routes):_ Colocate directly under `src/routes/<route>/` (`components/`, `api/`, `schemas/`) without empty `features/` scaffolding until independent workflows emerge.
  - _Feature-Sliced Design (FSD)_ (large multi-squad frontends): Enforce strict top-down layer imports (`app` → `pages` → `widgets` → `features` → `entities` → `shared`), forbid cross-slice imports on the same layer, and expose slices strictly via public APIs.
  - _Clean / Hexagonal_ (complex domain rules tested outside React): Keep `domain/` and `application/` pure TypeScript with zero `react`, `axios`, or router imports; point `adapters/react/` and `adapters/http/` inward toward `application/ports/`.
  - _Workspace Monorepos (`apps/*`, `packages/*`):_ Consume shared workspace packages strictly through `package.json` `exports` subpaths (`@org/ui/button`)—never via relative paths into `../../packages/*/src/*`—and disallow `packages/*` from importing `apps/*`.
- **Enforce architectural boundaries mechanically in ESLint Flat Config.** Use `defineConfig` from `'eslint/config'` (`ESLint >= 9.22.0`; not `@deprecated` `tseslint.config()`) with zone-scoped `no-restricted-imports` patterns for zero-plugin layer and `@/features/*/*` isolation—and adopt `eslint-plugin-boundaries` when you also need element-aware enforcement across relative sibling-slice imports—plus `tsc --noEmit` to verify full cross-module blast radius ([TypeScript](../framework-agnostic/typescript.md), [Navigate the codebase](../../../RULES.md#navigate-the-codebase)).

### Don't

- **Never organize medium-to-large apps into flat technical-role buckets** (`src/components/`, `src/containers/`, `src/hooks/`, `src/services/`, `src/utils/` mixing unrelated business domains) unless matching a small existing repository's established convention.
- **Never import upward against the dependency DAG** (`shared/` importing `features/`, `routes/`, or `app/`, or `features/` importing `routes/` or `app/`) or introduce circular imports.
- **Never reach deep into another feature's internals** (`@/features/invoices/internal/invoiceStore` or `../../invoices/components/InternalRow`).
- **Never create `shared/index.ts` or `shared/ui/index.ts` mega-barrels**, and never import a feature's own `index.ts` barrel from within that feature.
- **Never leak domain-specific business logic or entity types** (`Invoice`, `Checkout`, `WorkspaceAccount`) into `shared/lib/` or `shared/ui/`—keep `shared/` reusable across any product domain.
- **Never disguise pure utilities, raw data-fetching wrappers, or domain state inside `hooks/` or `shared/hooks/`**—do not prefix non-hook helpers with `use*`, build bespoke `useEffect` + `fetch` hooks where `queries/` owns server state, or place feature-coupled hooks (`useInvoiceFilters`) in `shared/hooks/`.
- **Never embed raw `axios`/`fetch` transport calls, unvalidated `JSON.parse()` casts, or silent `catch {}` blocks directly inside route entry files** ([React](../react-libraries/react.md)).
- **Never stack feature-specific mutable state Context providers at `src/app/` ("Provider Hell")** or duplicate URL/server state across React Context, client stores, and query caches.
- **Never disable architectural `no-restricted-imports` or `boundaries/*` lint rules** via `eslint-disable` comments or config overrides.

## Minimal patterns

### Reference Feature-First layout and dependency flow

```text
src/
├── app/                              # Root providers, router, startup env check
│   ├── AppProviders.tsx
│   └── router.tsx
├── routes/                           # Thin route shells (URL state + feature composition)
│   └── BillingWorkspaceRoute.tsx     # Composes account-switcher + invoices
├── features/                         # Self-contained vertical business slices
│   ├── account-switcher/
│   │   └── components/AccountSwitcher.tsx
│   └── invoices/
│       ├── api/invoicesApi.ts           # Axios/fetch + Zod boundary parsing
│       ├── components/InvoicePanel.tsx
│       ├── hooks/useInvoiceSelection.ts # Feature-scoped stateful React hook (.ts)
│       ├── queries/invoiceQueries.ts    # Query key factory + queryOptions
│       ├── schemas/invoiceSchema.ts     # Zod contracts + z.infer types
│       └── InvoicePanel.test.tsx        # Colocated feature integration test
└── shared/                           # Domain-agnostic primitives (Rule of Three)
    ├── api/httpClient.ts
    ├── config/env.ts
    ├── hooks/useOnlineStatus.ts      # Domain-agnostic React hook (Rule of Three)
    ├── lib/formatCurrency.ts         # Pure generic helper (zero React/domain imports)
    └── ui/
        ├── ErrorBoundary.tsx
        └── StatusBadge.tsx           # Direct import (@/shared/ui/StatusBadge, no mega-barrel)
```

### Thin route composing decoupled sibling features

```tsx
import { lazy, Suspense, useState } from 'react';
import { AccountSwitcher } from '@/features/account-switcher/components/AccountSwitcher';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';

const InvoicePanel = lazy(() => import('@/features/invoices/components/InvoicePanel'));

const ACCOUNTS = [
  { id: 'acct-north', label: 'North Region' },
  { id: 'acct-south', label: 'South Region' },
] as const;

export function BillingWorkspaceRoute() {
  const [accountId, setAccountId] = useState<string>(ACCOUNTS[0].id);

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-slate-900">Workspace Billing</h1>
          <p className="text-sm text-slate-600">
            Review regional account statements and payment status.
          </p>
        </div>
        <AccountSwitcher
          accounts={ACCOUNTS}
          selectedAccountId={accountId}
          onSelectAccount={setAccountId}
        />
      </header>

      <ErrorBoundary resetKeys={[accountId]}>
        <Suspense
          fallback={
            <div className="h-48 w-full animate-pulse rounded-lg bg-slate-100 motion-reduce:animate-none" />
          }
        >
          <InvoicePanel accountId={accountId} />
        </Suspense>
      </ErrorBoundary>
    </main>
  );
}
```

### Mechanical layer and slice boundaries in ESLint Flat Config

```ts
import js from '@eslint/js';
import { defineConfig } from 'eslint/config'; // ESLint >= 9.22.0
import tseslint from 'typescript-eslint';

// Keep project-wide deprecated-API path restrictions (see typescript.md) in a shared array
// so zone overrides below preserve them alongside architectural boundary patterns.
const restrictedPaths: { name: string; importNames?: string[]; message: string }[] = [];

export default defineConfig(
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { paths: restrictedPaths }],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: restrictedPaths,
          patterns: [
            {
              group: [
                '@/features/**',
                '@/routes/**',
                '@/app/**',
                '../**/features/**',
                '../**/routes/**',
                '../**/app/**',
              ],
              message:
                'Architecture violation: shared/ must stay domain-agnostic and never import from features/, routes/, or app/.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: restrictedPaths,
          patterns: [
            {
              group: ['@/routes/**', '@/app/**', '../**/routes/**', '../**/app/**'],
              message:
                'Architecture violation: features/ must not import upward from routes/ or app/.',
            },
            {
              group: ['@/features/*/*'],
              message:
                'Do not reach into sibling feature internals; compose upward in routes/ or use an explicit contract.',
            },
          ],
        },
      ],
    },
  },
);
```

## Verification and references

- Run `eslint .` with zone-scoped `no-restricted-imports` (or `eslint-plugin-boundaries`) and `tsc --noEmit` to verify zero upward imports, cross-feature leaks, or broken contracts.
- Inspect `vite build` output when adding routes or shared modules to confirm route-level `React.lazy` chunks split cleanly and `shared/` stays free of mega-barrel bloat.
- Skill and sibling references: [Routing & URL State](routing-and-url-state.md), [Error Handling](error-handling.md), [Performance](performance.md), [Security](security.md), [Release & Deployment](release-and-deployment.md), [Testing](testing.md), [Accessibility](accessibility.md), [UI Craft](ui-craft.md), [TypeScript](../framework-agnostic/typescript.md), [Project architecture](../../../.agents/skills/react-web-engineering/references/project-architecture.md), [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md), [Navigate the codebase](../../../RULES.md#navigate-the-codebase), [React Web Performance](../../../.agents/skills/react-web-performance/SKILL.md), [React Web Security](../../../.agents/skills/react-web-security/SKILL.md).
- Maintainer and ecosystem references: [Thinking in React](https://react.dev/learn/thinking-in-react), [React Server and Client Components](https://react.dev/reference/rsc/use-client), [ESLint Configuration Files (`defineConfig`)](https://eslint.org/docs/latest/use/configure/configuration-files), [ESLint `no-restricted-imports`](https://eslint.org/docs/latest/rules/no-restricted-imports), [Feature-Sliced Design](https://feature-sliced.design/).
