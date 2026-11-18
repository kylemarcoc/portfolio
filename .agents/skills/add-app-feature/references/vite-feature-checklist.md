# Vite App Feature Checklist (`portfolio` & `storefront`)

Use this checklist when adding a feature to `apps/portfolio` (`@portfolio/site`) or `apps/storefront` (`@portfolio/storefront`). Both run React 19.3.1, Vite, React Router 7.18.5 (`BrowserRouter`), Tailwind CSS v4, and i18next.

## 1. Workspace specifics

| Concern         | `apps/portfolio` (`@portfolio/site`)                                | `apps/storefront` (`@portfolio/storefront`)                                       |
| --------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Public base     | `/portfolio/` (`apps/portfolio/vite.config.js`)                     | `/portfolio/storefront/` (`apps/storefront/vite.config.js`)                       |
| Providers       | `I18nextProvider`, `ThemeProvider` (`src/app/providers/`)           | `I18nextProvider`, Redux `Provider`, `ToastProvider`, `QueryClientProvider`       |
| Routing         | `src/app/router/index.tsx` + `src/routes/index.ts`                  | `src/app/App.tsx` + `src/routes/`                                                 |
| Primary state   | Local React state, Context (`ThemeProvider`), React Hook Form       | Redux Toolkit (`src/app/store/index.ts`), TanStack Query v5, local route state    |
| Shared app code | `src/shared/` (`components/`, `content/portfolio-data.ts`, `lib/`)  | Introduce `src/shared/` only when a second feature shares domain-independent code |
| Translations    | `src/app/locales/en.ts` and `src/app/locales/fil.ts`                | `src/app/locales/en.ts` and `src/app/locales/fil.ts`                              |
| Theme behavior  | Light and dark (`data-ui-theme` + `dark` class via `ThemeProvider`) | Light theme via `@portfolio/ui` semantic tokens                                   |

## 2. Routing and composition

- Keep `BrowserRouter` `basename={import.meta.env.BASE_URL}` intact.
- Keep small, single-route UI colocated under `src/routes/<PageName>/`. Create `src/features/<kebab-case-name>/` with a public `index.ts` when the capability has independent business logic, server/API state, or more than one route consumer.
- Compose sibling features in the owning route (`src/routes/<PageName>/`) or `src/app/`, passing data via props and actions via callbacks.
- For cross-app links, follow the existing `import.meta.env.DEV && import.meta.env.VERCEL !== '1'` pattern in `apps/storefront/src/app/App.tsx` so standalone Vite dev, `vercel dev`, and GitHub Pages all resolve correctly.
- Remember GitHub Pages uses a portfolio-level `404.html` fallback; avoid assuming unbuilt nested storefront URLs work on Pages without matching static/router setup.

## 3. State, API, and forms

- **Forms (`portfolio`)**: Use React Hook Form with typed `defaultValues`, explicit field rules or schema validation, `isSubmitting` protection, accessible `aria-invalid` / `aria-describedby` messages, and preserved input on failure.
- **Server state (`storefront`)**:
  - Put Axios requests in `src/features/<feature>/api/<kebab-case>.ts`. Read payloads as `unknown`, validate required fields before returning domain types, forward `AbortSignal`, and sanitize logged error metadata (e.g., `getSafeErrorSummary` pattern).
  - Put TanStack Query hooks and structured serializable query keys in `src/features/<feature>/hooks/useSomething.ts`. Keep `AppProviders.tsx` defaults (`retry: 1`, `refetchOnWindowFocus: false`) in mind and override per query/mutation only when justified.
  - Gate conditional reads with `enabled` or `skipToken` and keep remote data in Query cache rather than copying it into Redux.
- **Client state (`storefront`)**:
  - Add new feature slices inside `src/features/<feature>/`, export the reducer/actions from the feature's `index.ts`, and register the reducer in `apps/storefront/src/app/store/index.ts`.
  - Keep reducers pure and deterministic; pass constraints (such as stock caps) explicitly through typed action payloads.
- **URL state**: Use `useSearchParams` from `react-router-dom` when filters, search, sorting, or pagination should survive reload or Back navigation; validate/default parameters at the route and reset `page` when filters change.

## 4. Naming, styling, and translations

- Use `PascalCase.tsx` for component files, `useSomething.ts` for hook files, `kebab-case/` for feature folders, and `kebab-case.ts` for new API/utility files (preserve existing camelCase file pairs when extending untouched modules).
- Style with existing Tailwind CSS v4 utilities and `--ui-*` / `ui-*` tokens from `src/app/styles/globals.css` (`@source` already scans `packages/ui/src/components`).
- Add matching keys to **both** `src/app/locales/en.ts` and `src/app/locales/fil.ts` for all user-visible text, accessible labels, validation errors, and status announcements.
- Keep `ThemeProvider` (`portfolio`) and language switcher controls functional on new routes; verify both light and dark contrast in `portfolio`.

## 5. Colocated tests

- Place `ComponentName.test.tsx` beside components/routes, `useSomething.test.ts(x)` beside hooks, and `<module>.test.ts` beside API/slice/utility modules.
- Import Vitest APIs explicitly (`afterEach`, `describe`, `expect`, `it`, `vi`), call `afterEach(cleanup)`, and use Testing Library `fireEvent` (unless `user-event` is declared in that workspace).
- Wrap route/hook tests in fresh `MemoryRouter`, `I18nextProvider`, `QueryClient` (`retry: false` for non-retry scenarios), and Redux `store` instances per test; restore mocks/stubs after each test.
