# Next.js App Router Feature Checklist

Use this checklist when adding a feature to a Next.js App Router workspace under `apps/*`. Inspect the target workspace's `package.json`, `next.config.*`, `README.md` (if present), and `src/app/` before editing to confirm its exact runtime configuration, naming style, and trust boundaries.

## 1. Framework, routing, and naming

- **Base path & config**: Inspect `next.config.*` (`basePath`, `trailingSlash`, `transpilePackages`, `serverExternalPackages`) and respect `basePath` in all browser route paths, Server Action callers, and API requests.
- **App Router files**: Keep reserved framework filenames (`page.tsx`, `layout.tsx`, `route.ts`, `loading.tsx`, `error.tsx`) in `src/app/`. Keep pages and Route Handlers thin; delegate domain logic to `src/features/<feature>/`.
- **Feature filenames**: Match the owning workspace's existing feature filename convention (such as kebab-case files like `upload-step.tsx`, `use-workflow.ts`, `client.ts`, `schemas.ts`), while exporting `PascalCase` components and `useCamelCase` hooks.
- **Language & theme**: Follow the workspace's configured localization setup (English-only by default unless `i18next` or another locale layer is configured) and root `data-ui-theme` setting in `src/app/layout.tsx`.

## 2. Server vs. client trust boundaries

- Keep `src/app/` Server Components free of `'use client'`; call `await connection()` from `next/server` when rendering request-time dynamic configuration in an async Server Component.
- Mark interactive UI components and client hooks with `'use client'`.
- Mark server-only persistence, query, and service modules (`data.ts`, `service.ts`, `queries.ts`, `src/server/*`) with `import 'server-only';` so client bundles fail fast if imported from browser code.
- **Public barrels & client safety**: Never import a mixed server/UI `index.ts` barrel from a `'use client'` file or external browser consumer. Use relative imports inside the feature and expose a separate client-safe entry point (for example, `client-entry.ts`) when browser code outside the feature needs imports.
- Keep server credentials, database/storage service keys, webhook signing keys, and privileged integrations strictly on the server; treat `NEXT_PUBLIC_*` variables and props passed into Client Components as public.

## 3. Validation, authorization, and API contracts

- **Runtime validation**: Validate every Server Action (`'use server'`) input, Route Handler body/params, and external client JSON payload with the workspace's runtime validator (such as Zod). Never expose raw validation issues or stack traces to users.
- **Envelopes & HTTP policies**:
  - Preserve the workspace's Server Action result envelope (for example, `{ ok: true, data } | { ok: false, error, status }`).
  - Export `runtime = 'nodejs'` and `dynamic = 'force-dynamic'` on Route Handlers that rely on Node integrations or per-request auth, return structured JSON `{ error }` with explicit HTTP status codes on failures, and set `Cache-Control: no-store` on private responses.
- **Authorization & ownership**:
  - Verify the session/caller identity, expiry, and resource ownership on the server in every protected Server Action and Route Handler before reading or mutating private resources.
  - Keep tokens, credentials, and private payloads out of Web Storage, IndexedDB, query keys, navigable URLs, and logs.
  - When transferring files over signed storage URLs, validate the URL against the expected HTTPS base origin and path before uploading or downloading, and transfer bytes with `credentials: 'omit'` and `referrerPolicy: 'no-referrer'`.
- **Background jobs & cancellation**:
  - Persist durable job state before dispatching background events, keep private payloads out of event payloads, and keep job completion idempotent.
  - Support `AbortSignal` / cancellation for browser fetches and polling loops; ignore late responses after workflow reset or session expiry.

## 4. Styling and tests

- Reuse `@portfolio/ui` components and `--ui-*` tokens alongside `src/app/globals.css` (which declares `@source` pointing to `packages/ui/src/components`).
- **Tests (`vitest run --environment node` or the workspace's configured test script)**:
  - Node-environment tests (`*.test.ts`) exercise schemas, reducers/helpers, HTTP/service ownership, and isolated database transitions (such as PGlite) with mocked external storage/event boundaries.
  - Component and browser-hook tests (`*.test.tsx`, or hook tests using DOM/fetch) must include `// @vitest-environment jsdom` at line 1 in Node-default workspaces, import Vitest APIs explicitly, and call `afterEach(cleanup)`.
  - Verify authorization checks (`401`/`403`/`404`), malformed payloads, cancellation, cleanup/revocation, and redacted error messages.
