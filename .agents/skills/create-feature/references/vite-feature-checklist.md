# Vite + React App Feature Checklist

Use this checklist when adding a feature to a Vite + React workspace under `apps/*`. Inspect the target workspace's `package.json`, `vite.config.*`, `README.md` (if present), and `src/app/` before editing to confirm its exact installed dependencies and conventions.

## 1. Discover workspace configuration

Check these locations in the owning app before designing the slice:

| Concern         | Where to inspect in `apps/<app>/`                                                |
| --------------- | -------------------------------------------------------------------------------- |
| Package & stack | `package.json` (workspace name, installed router/form/i18n/state/test libraries) |
| Public base     | `vite.config.*` (`base`, `@` alias, dev/preview ports, Vitest environment)       |
| Providers       | `src/app/providers/` (theme, toast, i18n, query client providers if configured)  |
| Routing         | `src/app/router/` and `src/routes/` (if multi-route with React Router)           |
| App-local code  | `src/shared/` (components, content, helpers, or cross-feature client stores)     |
| Translations    | `src/app/locales/` or `src/app/i18n.*` (only if `i18next` is configured)         |
| App guardrails  | `apps/<app>/README.md` (base path, hidden routes/sections, env vars, checks)     |

## 2. Routing and composition

- Keep `BrowserRouter` `basename={import.meta.env.BASE_URL}` (when React Router is used) intact so subpath deployments continue to work.
- Keep small, single-route UI colocated under `src/routes/<PageName>/`. Create `src/features/<kebab-case-name>/` with a public `index.ts` when the capability has independent business logic, external/realtime state, or more than one route consumer.
- Compose sibling features in the owning route (`src/routes/<PageName>/`) or `src/app/`, passing data via props and actions via callbacks.
- Respect any static-host fallback behavior (such as a GitHub Pages `404.html` or Vercel SPA rewrite) configured for the app.

## 3. State, API, and forms

- **Forms**: Prefer React Hook Form + Zod for complex forms and schema validation (keep simple forms on lightweight React state or inline RHF field rules when Zod is not installed). Use typed `defaultValues`, `isSubmitting` protection, accessible `aria-invalid` / `aria-describedby` messages, and preserved input on failure.
- **External / realtime adapters**: Put transport logic in `src/features/<feature>/api/<kebab-case>.ts`. Validate incoming payloads from `unknown` with focused type guards or schemas before returning domain types, clean up subscriptions and forward `AbortSignal` where applicable, and keep credentials out of logs and public payloads. Treat `VITE_*` variables as public.
- **Feature state**: Start with `useState` for simple local UI state, `useReducer` for complex multi-action transitions, and React Context for dependency injection or stable subtree values (combined with `useReducer` when appropriate). Introduce Zustand only when shared client state across distant components or features justifies it—place feature stores in `src/features/<feature>/store/` (or feature-independent cross-feature stores in `src/shared/store/`, never `src/app/store/` for feature imports), with typed actions, focused selectors, and an explicit `reset` action. Do not introduce Redux Toolkit by default.
- **Server state (when adopting HTTP caching)**: Prefer TanStack Query v5 (`QueryClientProvider` in `src/app/providers/`), serializable query keys, `skipToken`/`enabled` for conditional reads, `AbortSignal` forwarding, and `useMutation` for writes; never mirror remote query data into Zustand, Redux, or Context.
- **URL state**: Use `useSearchParams` (from `react-router-dom`) when filters, search, sorting, invite codes, or pagination should survive reload or Back navigation; validate/default parameters at the route and preserve unrelated search parameters.

## 4. Naming, styling, and translations

- Use `PascalCase.tsx` for component files, `useSomething.ts` for hook files, `kebab-case/` for feature folders, and `kebab-case.ts` for new API/utility files (preserve existing camelCase file pairs when extending untouched modules).
- Style with existing Tailwind CSS v4 utilities and `--ui-*` / `ui-*` tokens imported in the app's global stylesheet (which already declares `@source` pointing to `packages/ui/src/components`).
- If the app uses `i18next`, add matching keys to **every** configured locale resource together for all user-visible text, accessible labels, validation errors, and status announcements. Keep English-only apps English-only.
- If the app provides theme or language controls, keep them functional on new routes and verify light and dark contrast.

## 5. Colocated tests

- Place `ComponentName.test.tsx` beside components/routes, `useSomething.test.ts(x)` beside hooks, and `<module>.test.ts` beside API/utility modules.
- Import Vitest APIs explicitly (`afterEach`, `describe`, `expect`, `it`, `vi`), call `afterEach(cleanup)`, and use Testing Library `fireEvent` (unless `@testing-library/user-event` is declared in that workspace).
- Wrap route/hook tests in fresh router (`MemoryRouter`), i18n, and (when adopted) `QueryClient` (`retry: false` for non-retry scenarios) instances per test; reset Zustand stores, inject transport doubles where applicable, and restore mocks/stubs after each test.
