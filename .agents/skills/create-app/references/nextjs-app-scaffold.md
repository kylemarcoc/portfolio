# Next.js App Router Minimal Scaffold

Use this blueprint when creating a workspace under `apps/<name>` that requires Node.js APIs, Server Actions, SSR, server-side secrets, or background jobs. Build strictly from the monorepo contract and target architecture in `docs/` — **do not** clone sibling apps or carry over unrelated native binaries, jobs, or custom CSS.

## 1. Bare minimum directory layout

Start with only the files required to typecheck, lint, test, and build:

```text
apps/<name>/
├── next-env.d.ts
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
└── src/
    └── app/
        ├── globals.css
        ├── layout.tsx
        └── page.tsx
```

Add `src/features/<feature>/`, `src/app/api/`, `src/server/`, `src/lib/`, `.env.example`, `README.md`, `vercel.json`, or `scripts/create-pages-handoff.mjs` only when the app's requirements justify them.

## 2. Invariant monorepo contract

### `package.json`

- `"name": "@portfolio/<name>"`, `"private": true`, `"version": "0.0.0"`, `"type": "module"`.
- Required Turbo-aligned scripts:
  - `"dev": "next dev -p <unused-port>"` (pick a non-colliding port from [Monorepo wiring and validation](./monorepo-wiring-and-validation.md) so `npm run dev` runs cleanly alongside other apps)
  - `"start": "next start"`
  - `"build": "next build"`
  - `"typecheck": "next typegen && tsc --noEmit"`
  - `"test": "vitest run --environment node"`
- Workspace dependencies:
  - `"@portfolio/ui": "*"` in `dependencies`
  - `"@portfolio/tsconfig": "*"` in `devDependencies`
- Core runtime & tooling (`next`, `react`, `react-dom`, `tailwindcss`, `@tailwindcss/postcss`, `typescript`, `vitest`, `jsdom`, `@testing-library/react`, `@types/react`, `@types/react-dom`): read current version ranges from the root lockfile or existing workspaces to reuse locked versions.

### `next.config.ts`

Keep configuration minimal and aligned with `@portfolio/ui` source transpilation:

```ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  basePath: '/<base>/<name>', // omit or adjust to match deployment routing
  trailingSlash: true,
  transpilePackages: ['@portfolio/ui'],
};

export default nextConfig;
```

Add `serverExternalPackages` or `outputFileTracingIncludes` only when the app uses native/Node packages that cannot be bundled.

### `tsconfig.json` and `postcss.config.mjs`

- `tsconfig.json`: extend `@portfolio/tsconfig/base.json`, set `"allowJs": true`, `"paths": { "@/*": ["./src/*"] }`, `"plugins": [{ "name": "next" }]`, and include `["next-env.d.ts", ".next/types/**/*.ts", "**/*.ts", "**/*.tsx"]` with `"exclude": ["node_modules"]`.
- `postcss.config.mjs`: register `'@tailwindcss/postcss': {}`.

### `src/app/globals.css`, `layout.tsx`, and `page.tsx`

- `src/app/globals.css`:

```css
@import 'tailwindcss';
@import '@portfolio/ui/styles.css';
@import '@portfolio/ui/base.css' layer(base);

/* 4 levels up from apps/<name>/src/app/globals.css */
@source '../../../../packages/ui/src/components';
```

- `src/app/layout.tsx`: Server Component importing `./globals.css`, exporting typed `metadata` and `viewport`, and rendering `<html lang="en" data-ui-theme="light"><body>{children}</body></html>`.
- `src/app/page.tsx`: Keep page files thin; delegate feature UI and operations to `src/features/<feature>/`.
- **Oxlint requirement**: Add `apps/<name>/src/app/**/*.{ts,tsx}` to the Next.js `react/only-export-components` `allowExportNames` override in root `.oxlintrc.json` so `metadata`, `viewport`, `dynamic`, `runtime`, `revalidate`, and `maxDuration` do not emit lint warnings.

### Testing baseline

- Node-environment tests (`*.test.ts`) run directly under `vitest run --environment node`.
- Component and browser-hook tests (`*.test.tsx` or DOM/fetch hook tests) must include `// @vitest-environment jsdom` on line 1, import Vitest APIs explicitly, and call `afterEach(cleanup)`.
- Include at least one smoke test (component or server contract test) before finalizing the scaffold.

## 3. Opt-in capability modules

Add each capability **only** when the app (or migrated feature) requires it:

| Capability                   | When to add                                                  | Conventions to follow                                                                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dynamic runtime config**   | Reading request-time env vars or cookies in `page.tsx`       | Call `await connection()` from `next/server` inside the async Server Component before reading runtime configuration.                                                                                  |
| **Client interactivity**     | Browser state, event handlers, or hooks                      | Mark interactive modules `'use client'`. Keep `src/app/` Server Components free of `'use client'`.                                                                                                    |
| **Server-only layer**        | DB, storage, secrets, auth, or third-party SDKs              | Place integrations in `src/server/`, add `server-only` dependency, and put `import 'server-only';` at the top of server-only modules. Never expose secrets in `NEXT_PUBLIC_*`.                        |
| **Route Handlers / Actions** | HTTP APIs or form/workflow mutations                         | Validate all external inputs with Zod 4; return structured envelopes; export `runtime = 'nodejs'` and `dynamic = 'force-dynamic'` on Node routes; set `Cache-Control: no-store` on private responses. |
| **Feature barrels**          | Features exporting both UI and server operations             | Keep kebab-case filenames under `src/features/<feature>/`. Never import a mixed server/UI barrel from a `'use client'` file; expose a separate client-safe entry point if needed.                     |
| **Pages handoff / docs**     | App deploys on a Node host while static Pages hosts the site | Add a workspace `README.md`, `.env.example`, optional workspace `vercel.json`, and a Pages handoff generator script if GitHub Pages linking is requested.                                             |
