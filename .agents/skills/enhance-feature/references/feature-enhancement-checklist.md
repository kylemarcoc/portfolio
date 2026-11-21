# Feature Enhancement Checklist & Validation

Use this reference when enhancing, hardening, or cleaning up an existing feature or React component in `apps/*` or `packages/ui`.

## 1. Common enhancement focus areas

- **State & effect hygiene**:
  - Eliminate duplicated sources of truth (replace state-syncing `useEffect` blocks with render-time derivation or pure selectors).
  - Keep `useReducer` transitions pure, deterministic, and unit-testable with discriminated union actions.
  - Guard against race conditions: cancel superseded requests via `AbortSignal`, ignore stale async responses after reset/unmount/revision change, and revoke created object URLs on cleanup.
- **Validation & error recovery**:
  - Parse untrusted external payloads from `unknown` at the adapter or action boundary before mapping to domain types.
  - Surface clear, user-safe errors without leaking stack traces, raw schema dumps, credentials, signed URLs, or private document contents.
  - Preserve user edits on submission failures and block duplicate submits while pending.
- **UX edge states & accessibility**:
  - Verify loading, empty, error, disabled, and confirmation states at narrow and wide viewports.
  - Ensure visible labels, `aria-invalid`/`aria-describedby` error wiring, keyboard accessibility, focus restoration on modals, and `role="status"` / `role="alert"` announcements.
- **Evidence-based performance**:
  - Separate data-computation cost from DOM rendering cost before optimizing.
  - Evaluate `@portfolio/ui/virtualized` (only where the optional TanStack Virtual peer is installed/approved) or lazy boundaries only when measurements justify them.

## 2. Stack-specific guardrails

Inspect the owning workspace's `package.json`, framework config (`vite.config.*` or `next.config.*`), and nearby code to apply the matching checklist:

### Vite + React apps (`apps/*`)

- **Routing & URL state**: Keep `BrowserRouter` base path (`import.meta.env.BASE_URL`) intact. When using `useSearchParams`, validate and default query params at the route boundary and preserve unrelated params on update.
- **Forms & adapters**: Keep simple forms lightweight and use typed `defaultValues` + `isSubmitting` protection when using React Hook Form (with Zod where installed). Keep HTTP/realtime transport logic inside `src/features/<feature>/api/` with clean subscription teardown.
- **Localization & theme**: If the app configures `i18next` locale resources, update every configured locale file together for all visible text, accessible labels, and validation/status messages. Verify light and dark theme parity when `ThemeProvider` is used.
- **Testing**: Colocate `*.test.ts(x)` files with explicit Vitest imports (`afterEach`, `describe`, `expect`, `it`, `vi`), `afterEach(cleanup)`, fresh router/i18n/store providers per test, and injected transport doubles.

### Next.js App Router apps (`apps/*`)

- **Naming & directives**: Preserve the workspace's existing filename conventions (such as kebab-case feature files with `PascalCase` components and `useCamelCase` hooks). Keep `'use client'` strictly on interactive client UI/hooks and `import 'server-only';` on server persistence, queries, and service modules.
- **Barrel client safety**: Never import a mixed server/UI `index.ts` barrel from a `'use client'` file or browser consumer. Use direct relative imports inside the feature and a dedicated client-safe entry point if external browser code needs access.
- **Validation, envelopes & trust boundaries**:
  - Validate every Server Action, Route Handler, and client transfer payload with the workspace's runtime validator (Zod).
  - Preserve the workspace's Server Action result envelope (for example, `{ ok: true, data } | { ok: false, error, status }`) and HTTP error `{ error }` + explicit status codes.
  - Keep session/authorization checks on the server for every protected read or mutation, preserve `Cache-Control: no-store` on private session responses, keep bearer tokens in memory only, and validate signed storage URLs (`credentials: 'omit'`, `referrerPolicy: 'no-referrer'`).
  - Keep background job dispatch idempotent and omit private payloads from event payloads.
- **Testing**: Keep Node-environment tests (`*.test.ts`) exercising schemas, reducers, services, authorization (`401`/`403`/`404`), and isolated database state (such as PGlite); add `// @vitest-environment jsdom` at line 1 of browser hook/component test files in Node-default workspaces.

### Shared UI (`packages/ui`) & Storybook

- **Entry-point isolation (`packages/ui/package.json`)**: Export core primitives from `packages/ui/src/index.ts` (`@portfolio/ui`); keep optional peer integrations isolated in `@portfolio/ui/router` (`react-router-dom`) and `@portfolio/ui/virtualized` (`@tanstack/react-virtual`).
- **Props, refs, and styling**: Use `ComponentPropsWithRef`/`ComponentPropsWithoutRef`, React 19 `ref` as a prop, `--ui-*`/`ui-*` semantic tokens (with optional CSS Modules in `@layer components`), and zero app copy, translations, or domain coupling.
- **Stories & docs**: Update colocated `*.stories.tsx` (`@storybook/react-vite`, `tags: ['autodocs']`, key interactive/edge states) and update `packages/ui/README.md` whenever public exports, props, or accessibility contracts change.

## 3. Oxlint & architectural boundaries (`.oxlintrc.json`)

Every modified file must satisfy:

- **Feature barrel discipline (`no-restricted-imports`)**: Outside a feature, import only from `@/features/<name>`. Inside `src/features/<name>/`, use relative sibling imports (`./...`, `../...`) and never import your own `index.ts` (`import/no-cycle`).
- **One-way layering (`no-restricted-imports`)**:
  - `apps/*/src/{features,lib,server}/**/*` must not import from `app/` or `routes/`.
  - `apps/*/src/shared/**/*` must not import from `app/`, `features/`, or `routes/`.
- **Cross-app isolation**: Never import source files from another app under `apps/*`; consume shared UI through `@portfolio/ui` public entry points.
- **Hooks & type safety**: Respect `react/rules-of-hooks`, `react/only-export-components`, `jsx-a11y/alt-text`, `typescript/no-explicit-any`, and `typescript/no-non-null-assertion`.

## 4. Verification command matrix

Run from the repository root. Use `npm.cmd` and `npx.cmd` on Windows PowerShell if `.ps1` launchers are blocked.

### Format changed files only

```sh
npx --no-install prettier --write <changed-files>
npx --no-install prettier --check <changed-files>
```

### Single-app feature enhancement

Discover `<workspace-name>` from `apps/<app>/package.json`:

```sh
npm run lint
npm run test --workspace=<workspace-name> -- <workspace-relative-test-path>
npm run test --workspace=<workspace-name>
npm run typecheck --workspace=<workspace-name>
npm run build --workspace=<workspace-name>
```

### Changes touching `packages/ui`, shared exports, or multiple apps

Run the full CI suite:

```sh
npm run lint
npm run format:check
npm run test
npm run typecheck
npm run build
```
