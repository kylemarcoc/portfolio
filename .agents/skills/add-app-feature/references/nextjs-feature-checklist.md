# Next.js App Feature Checklist (`apps/sanitiser`)

Use this checklist when adding a feature to `apps/sanitiser` (`@portfolio/sanitiser`), which runs Next.js 16 App Router with Node.js APIs, Supabase PostgreSQL/Storage, Inngest background jobs, Zod 4, and English-only UI.

## 1. Framework, routing, and naming

- **Base path & config**: `apps/sanitiser/next.config.ts` sets `basePath: '/portfolio/sanitiser'`, `trailingSlash: true`, `transpilePackages: ['@portfolio/ui']`, and `serverExternalPackages: ['@napi-rs/canvas', 'pdfjs-dist']`. Respect `basePath` in all browser route paths and API calls.
- **App Router files**: Keep reserved framework filenames (`page.tsx`, `layout.tsx`, `route.ts`) in `src/app/`. Keep `src/app/page.tsx` and Route Handlers thin; delegate domain logic to `src/features/<feature>/`.
- **Feature filenames**: Use **kebab-case** for all files under `src/features/` (for example, `upload-step.tsx`, `use-sanitiser-workflow.ts`, `client.ts`, `schemas.ts`), while exporting `PascalCase` components and `useCamelCase` hooks.
- **Language & theme**: The sanitiser is English-only (do not add i18next). `src/app/layout.tsx` sets `data-ui-theme="light"`.

## 2. Server vs. client trust boundaries

- Keep `src/app/` Server Components free of `'use client'`; call `await connection()` when rendering request-time dynamic config (`page.tsx`).
- Mark interactive UI components and client hooks with `'use client'`.
- Mark server-only persistence/service modules (`data.ts`, `service.ts`, `queries.ts`, `src/server/*`) with `import 'server-only';` so client bundles fail fast if imported from browser code.
- **Public barrels & client safety**: `src/features/workflow/index.ts` serves server callers (exporting UI + jobs/queries/service). Never import a mixed server/UI barrel from a `'use client'` file or outside browser consumer. Expose a separate client-safe entry point (e.g., `client-entry.ts`) if browser code outside the feature needs imports.
- Keep Supabase (`SUPABASE_*`), Inngest signing keys, and PDF binary integrations strictly on the server; treat `NEXT_PUBLIC_*` and any props passed into Client Components as public.

## 3. Validation, authorization, and API contracts

- **Runtime validation**: Validate every Server Action (`'use server'`) input, Route Handler body/params, and client file-transfer JSON payload with **Zod 4** (`schemas.ts`). Never expose raw Zod issue details to users.
- **Envelopes**:
  - Server Actions return `{ ok: true, data } | { ok: false, error, status }` (matching `src/features/workflow/actions.ts`).
  - HTTP Route Handlers export `runtime = 'nodejs'` and `dynamic = 'force-dynamic'` when using Node integrations/auth, return JSON `{ error }` with explicit HTTP status on failures, and set `Cache-Control: no-store` on private session responses via `src/lib/http-responses.ts` / `src/lib/utils.ts`.
- **Authorization & ownership**:
  - Verify the anonymous session bearer token (and session expiry/scope) on the server in every protected Server Action and HTTP Route Handler before reading or mutating documents, previews, jobs, or exports.
  - Keep bearer tokens in memory only — never persist tokens, PDFs, findings, or signed URLs in Web Storage, IndexedDB, query keys, or navigable URLs.
  - Validate signed Storage URLs against the expected HTTPS base origin and session path before client upload/download; transfer storage bytes using `credentials: 'omit'` and `referrerPolicy: 'no-referrer'`.
- **Background jobs & cancellation**:
  - Persist durable job rows in PostgreSQL before dispatching Inngest events; keep PDF contents and findings out of Inngest event payloads, and keep job completion idempotent.
  - Support `AbortSignal` / cancellation for preview fetches and polling loops; ignore late responses after workflow reset or session expiry.

## 4. Styling and tests

- Reuse `@portfolio/ui` components and `--ui-*` tokens alongside `src/app/globals.css` (`@source '../../../../packages/ui/src/components'`).
- **Tests (`vitest run --environment node`)**:
  - Node-environment unit/integration tests (`*.test.ts`) exercise schemas, reducers/helpers, HTTP/service ownership, and PostgreSQL transitions using PGlite (`workflow.test.ts` pattern) with mocked Storage/Inngest boundaries.
  - Component and browser-hook tests (`*.test.tsx`, or hook tests using DOM/fetch) must include `// @vitest-environment jsdom` at line 1 so Vitest loads jsdom cleanly.
  - Verify authorization checks (`401`/`403`/`404`), malformed payloads, cancellation, cleanup/revocation, and redacted error messages.
