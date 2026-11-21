# Vite App Feature Checklist (`portfolio`)

Use this checklist when adding a feature to `apps/portfolio` (`@portfolio/site`). It runs React 19.3.1, Vite, React Router 7.18.5 (`BrowserRouter`), Tailwind CSS v4, and i18next.

## 1. Workspace specifics

| Concern         | `apps/portfolio` (`@portfolio/site`)                                            |
| --------------- | ------------------------------------------------------------------------------- |
| Public base     | `/portfolio/` (`apps/portfolio/vite.config.js`)                                 |
| Providers       | `I18nextProvider`, `ThemeProvider` (`src/app/providers/`)                       |
| Routing         | `src/app/router/index.tsx` + `src/routes/index.ts`                              |
| Primary state   | Local React state, feature reducers, Context (`ThemeProvider`), React Hook Form |
| Shared app code | `src/shared/` (`components/`, `content/portfolio-data.ts`, `lib/`)              |
| Translations    | `src/app/locales/en.ts` and `src/app/locales/fil.ts`                            |
| Theme behavior  | Light and dark (`data-ui-theme` + `dark` class via `ThemeProvider`)             |

## 2. Routing and composition

- Keep `BrowserRouter` `basename={import.meta.env.BASE_URL}` intact.
- Keep small, single-route UI colocated under `src/routes/<PageName>/`. Create `src/features/<kebab-case-name>/` with a public `index.ts` when the capability has independent business logic, external/realtime state, or more than one route consumer.
- Compose sibling features in the owning route (`src/routes/<PageName>/`) or `src/app/`, passing data via props and actions via callbacks.
- Remember GitHub Pages uses a portfolio-level `404.html` fallback that serves the portfolio router.

## 3. State, API, and forms

- **Forms**: Prefer React Hook Form + Zod for complex forms and schema validation (keep simple forms like `ContactSection` on RHF field rules). Use typed `defaultValues`, `isSubmitting` protection, accessible `aria-invalid` / `aria-describedby` messages, and preserved input on failure.
- **External / realtime adapters**: Put transport logic in `src/features/<feature>/api/<kebab-case>.ts`. Validate incoming payloads from `unknown` with focused type guards before returning domain types, clean up subscriptions and forward `AbortSignal` where applicable, and keep credentials out of logs and public payloads.
- **Feature state**: Start with `useState` for simple local UI state, `useReducer` for complex multi-action transitions, and React Context for dependency injection or stable subtree values (combined with `useReducer` when appropriate). Introduce Zustand only when shared client state across distant components or features justifies it—place feature stores in `src/features/<feature>/store/` (or feature-independent cross-feature stores in `src/shared/store/`, never `src/app/store/` for feature imports), with typed actions, focused selectors, and an explicit `reset` action. Do not introduce Redux Toolkit by default.
- **Server state (when adopting HTTP caching)**: Prefer TanStack Query v5 (`QueryClientProvider` in `src/app/providers/`), serializable query keys, `skipToken`/`enabled` for conditional reads, `AbortSignal` forwarding, and `useMutation` for writes; never mirror remote query data into Zustand, Redux, or Context.
- **URL state**: Use `useSearchParams` from `react-router-dom` when filters, search, sorting, room codes, or pagination should survive reload or Back navigation; validate/default parameters at the route and preserve unrelated search parameters.

## 4. Naming, styling, and translations

- Use `PascalCase.tsx` for component files, `useSomething.ts` for hook files, `kebab-case/` for feature folders, and `kebab-case.ts` for new API/utility files (preserve existing camelCase file pairs when extending untouched modules).
- Style with existing Tailwind CSS v4 utilities and `--ui-*` / `ui-*` tokens from `src/app/styles/globals.css` (`@source` already scans `packages/ui/src/components`).
- Add matching keys to **both** `src/app/locales/en.ts` and `src/app/locales/fil.ts` for all user-visible text, accessible labels, validation errors, and status announcements.
- Keep `ThemeProvider` and language switcher controls functional on new routes; verify both light and dark contrast.

## 5. Colocated tests

- Place `ComponentName.test.tsx` beside components/routes, `useSomething.test.ts(x)` beside hooks, and `<module>.test.ts` beside API/utility modules.
- Import Vitest APIs explicitly (`afterEach`, `describe`, `expect`, `it`, `vi`), call `afterEach(cleanup)`, and use Testing Library `fireEvent` (unless `user-event` is declared in that workspace).
- Wrap route/hook tests in fresh `MemoryRouter`, `I18nextProvider`, and (when adopted) fresh `QueryClient` (`retry: false` for non-retry scenarios) instances per test; reset Zustand stores, inject transport doubles where applicable, and restore mocks/stubs after each test.
