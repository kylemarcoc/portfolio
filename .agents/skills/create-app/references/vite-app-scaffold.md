# Vite + React App Minimal Scaffold

Use this blueprint when creating a client-only or static SPA workspace under `apps/<name>`. Build strictly from the monorepo contract and target architecture in `docs/` — **do not** clone sibling apps or carry over unrelated content, locales, routes, or custom CSS.

## 1. Bare minimum directory layout

Start with only the files required to typecheck, lint, test, and build:

```text
apps/<name>/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.js
└── src/
    ├── main.tsx
    └── app/
        ├── App.tsx
        ├── App.test.tsx
        └── styles/
            └── globals.css
```

Add `public/`, `.env.example`, `src/routes/`, `src/features/<feature>/`, or `src/shared/` only when the app's requirements justify them.

## 2. Invariant monorepo contract

### `package.json`

- `"name": "@portfolio/<name>"`, `"private": true`, `"version": "0.0.0"`, `"type": "module"`.
- Required Turbo-aligned scripts:
  - `"dev": "vite"`
  - `"build": "vite build"`
  - `"typecheck": "tsc --noEmit"`
  - `"test": "vitest run"`
  - `"preview": "vite preview"`
- Workspace dependencies:
  - `"@portfolio/ui": "*"` in `dependencies`
  - `"@portfolio/tsconfig": "*"` in `devDependencies`
- Core runtime & tooling (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `typescript`, `vitest`, `jsdom`, `@testing-library/react`, `@types/react`, `@types/react-dom`): read current version ranges from the root lockfile or existing workspaces so the new app reuses already-locked versions without pulling duplicates.

### `tsconfig.json`

Extend `@portfolio/tsconfig/base.json` and configure the `@/*` source alias:

```json
{
  "extends": "@portfolio/tsconfig/base.json",
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"]
}
```

### `vite.config.js`

Use `defineConfig` from `vitest/config` so Vite and Vitest share one config:

- Set `base` to the app's public base path (for example, `'/'` or a configured subpath prefix matching deployment routing).
- Register `plugins: [react(), tailwindcss()]`.
- Map `@` to `fileURLToPath(new URL('./src', import.meta.url))`.
- Set unique, non-colliding `server.port` and `preview.port` with `strictPort: true` (check occupied ports in [Monorepo wiring and validation](./monorepo-wiring-and-validation.md)).
- Configure `test: { environment: 'jsdom' }`.

### `src/app/styles/globals.css`

Import Tailwind CSS v4, the shared UI tokens and base layer, and declare `@source` using the **exact relative path** from the CSS file to `packages/ui/src/components`:

```css
@import 'tailwindcss';
@import '@portfolio/ui/styles.css';
@import '@portfolio/ui/base.css' layer(base);

/* 5 levels up from apps/<name>/src/app/styles/globals.css */
@source '../../../../../packages/ui/src/components';
```

If `globals.css` lives in `src/app/globals.css` instead, adjust `@source` to `../../../../packages/ui/src/components`.

### `index.html` and `src/main.tsx`

- Set `<html lang="en" data-ui-theme="light">` by default.
- Reference public assets with `%BASE_URL%` (for example, `href="%BASE_URL%favicon.svg"`).
- Render `<StrictMode><App /></StrictMode>` from `src/main.tsx` and import `./app/styles/globals.css`.

### Testing baseline (`src/app/App.test.tsx`)

- Import Vitest APIs explicitly (`afterEach`, `describe`, `expect`, `it`, `vi`).
- Call `afterEach(cleanup)` from `@testing-library/react`.
- Use Testing Library `fireEvent` by default (declare `@testing-library/user-event` in the workspace manifest only if adopting `userEvent`).
- Include at least one smoke test asserting accessible rendered content.

## 3. Opt-in capability modules

Add each capability **only** when the app (or migrated feature) requires it:

| Capability               | When to add                                         | Conventions to follow                                                                                                                                               |
| ------------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Multi-route SPA**      | More than one page or URL search/path params        | Add `react-router-dom`, `src/app/router/index.tsx` (`BrowserRouter basename={import.meta.env.BASE_URL}`), and `src/routes/`. Use `@portfolio/ui/router` if needed.  |
| **Light/dark theme**     | User-toggleable theme is required                   | Add `src/app/providers/ThemeProvider.tsx` toggling `data-ui-theme` + `dark` class, plus an inline anti-FOUC script in `index.html` matching `theme-color`.          |
| **Localization (i18n)**  | Multiple languages are explicitly required          | Add `i18next` + `react-i18next`, `src/app/i18n.ts`, and `src/app/locales/<lang>.ts`. Keep apps English-only by default.                                             |
| **Feature modules**      | Independent business logic, API, or multi-route use | Create `src/features/<kebab-case>/` with explicit `index.ts` exports; use relative imports internally and `@/features/<name>` externally.                           |
| **App-local shared**     | Concrete second consumer within the same app        | Add `src/shared/` (`components/`, `hooks/`, `lib/`, `store/`, `utils/`). Keep it independent of `app/`, `routes/`, and `features/`.                                 |
| **State / HTTP / Forms** | Complex client state, server cache, or forms        | Follow `docs/state-management.md` & `docs/api-design.md`: prefer React state/reducers/Context first; adopt Zustand, TanStack Query v5, or RHF + Zod when justified. |
| **Public env vars**      | Client-side runtime configuration                   | Use `VITE_*` variables, document them in `.env.example`, and treat all `VITE_*` values as public (never store secrets).                                             |
