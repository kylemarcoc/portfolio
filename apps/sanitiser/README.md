# Sanitiser

This workspace serves the sanitiser at `/portfolio/sanitiser/` with Next.js App
Router and a Node.js API. The browser creates a private session and keeps its
opaque bearer token in memory. It sends the token with session requests to upload
PDFs to private temporary storage, run text extraction and matching in a worker
thread, save review decisions, and generate a flattened PDF after explicit
approval. The review plan download contains the original text matches and stays
in the browser.

## Source structure

This partial tree shows the main source ownership; generated output and private
runtime data are omitted.

```text
apps/sanitiser/
|-- src/
|   |-- app/
|   |   |-- api/v1/sessions/[sessionId]/  Streaming upload and binary preview/export routes
|   |   |-- globals.css                  App styling and shared UI source registration
|   |   |-- layout.tsx                   Root metadata and document layout
|   |   `-- page.tsx                     Server Component composing the workflow
|   |-- features/workflow/
|   |   |-- components/                  Interactive workflow and step UI
|   |   |-- hooks/                       Browser state, action calls, polling, binary fetches
|   |   |-- actions.ts                   Validated Server Actions with typed results
|   |   |-- queries.ts                   Authorized, uncached reads and binary responses
|   |   |-- data.ts                      Workflow persistence and session lifecycle
|   |   |-- service.ts                   Review, approval, uploads, and PDF job orchestration
|   |   |-- schemas.ts                   Shared Zod schemas
|   |   |-- types.ts                     Workflow, persistence, and action result types
|   |   `-- workflow.test.ts             Authorization and approval regression tests
|   |-- lib/utils.ts                     Environment-agnostic helpers and sample PDF generation
|   |-- instrumentation.ts               Next.js runtime cleanup registration
|   `-- server/
|       |-- db.ts                        SQLite connection
|       |-- auth.ts                      Token hashing and verification
|       `-- integrations/pdf-worker.mjs   PDF analysis and export worker
|-- scripts/                             Pages handoff generator
|-- Dockerfile                           Node runtime container
|-- next.config.ts                       Base path and server package configuration
|-- package.json                         Workspace scripts and dependencies
|-- postcss.config.mjs                    Tailwind PostCSS plugin
`-- tsconfig.json                        Shared TypeScript configuration
```

The source follows the repository's
[server-first architecture](../../docs/architecture.md#frontend-architecture).
Configuration, deployment files, and Next.js `instrumentation.ts` remain in their
required locations. No unused database/auth providers, UI folders, or placeholder
features are scaffolded.

## Backend

- Server Actions create anonymous sessions, delete documents and sessions, start
  analysis, save reviews, and approve exports. Each private operation checks the
  in-memory bearer token; shared Zod schemas validate action inputs. Expected
  failures return `{ ok: false, error, status }`.
- The interactive hook polls job state through a Server Action backed by
  `queries.ts`. Reads are explicitly uncached, so worker completion and review
  changes are immediately visible without tag invalidation. Initial rendering
  starts at mode selection and needs no private server data or query hydration.
- HTTP routes remain only for streaming PDF uploads (enforcing the 20 MiB limit
  without increasing the Server Action body limit), PNG previews, and PDF
  downloads. They delegate to the same feature service and queries. The former
  JSON session, analysis, review, approval, and job routes have been removed.
- `data.ts` owns tables, session authorization and persistence; `server/db.ts`
  owns the connection and `server/auth.ts` verifies tokens. The optional feature
  service contains complex workflow operations and the worker queue. The PDF
  integration worker runs with the `react-server` condition, allowing its
  `server-only` guard in a standalone Node worker.
- PDF uploads and generated files live under `.private/` locally or
  `SANITISER_DATA_DIR` in production. Sessions expire after one hour of inactivity;
  expired files are removed by a five-minute cleanup task. Clear a session in the
  footer to delete it immediately.

The backend accepts PDFs up to 20 MiB and 40 pages. It extracts selectable text
and matches email addresses, phone numbers, labelled names, postal addresses, and
dates of birth. It does not perform OCR, detect every type of personal data, or
guarantee that matches cover all sensitive content. Review the whole document.
The exported PDF is rebuilt from page images; searchable text, interactive form
controls, and original PDF metadata do not carry over. Unselected or excluded
findings keep their original appearance in the export.

This backend uses Node's built-in SQLite and a local disk worker. Run it as one
long-lived Node.js process with a persistent writable data volume. Do not deploy
multiple app instances against separate disks or use an ephemeral filesystem.
The root [deployment guide](../../docs/deployment.md) describes the GitHub Pages
handoff and the Docker runtime. The production host is configured with the
`SANITISER_PUBLIC_URL` repository variable when selected; it must serve this app
under `/portfolio/sanitiser/` over HTTPS.

## Commands

Run commands from the repository root:

| Task            | Command                                                              | Result                                                         |
| --------------- | -------------------------------------------------------------------- | -------------------------------------------------------------- |
| Develop         | `npm run dev:sanitiser`                                              | Starts Next.js at `http://localhost:3000/portfolio/sanitiser/` |
| Type-check      | `npm run typecheck --workspace=@portfolio/sanitiser`                 | Generates route types and runs TypeScript                      |
| Build           | `npm run build:sanitiser`                                            | Builds the Node.js app into `apps/sanitiser/.next/`            |
| Start built app | `npm run start --workspace=@portfolio/sanitiser`                     | Runs the production server on port 3000                        |
| Build container | `docker build -f apps/sanitiser/Dockerfile -t portfolio-sanitiser .` | Builds the app image from the repository root                  |

The default local data directory is `apps/sanitiser/.private/`. Set
`SANITISER_DATA_DIR` to an absolute writable directory to use another location.
Run the colocated feature tests with the repository's installed Vitest:

```sh
npx --no-install vitest run --root apps/sanitiser src/features/workflow/workflow.test.ts --environment node
```

These cover schema rejection, session isolation, review revisions, approval
idempotency, and superseded exports in both modes. Domain checks mock the queue;
a separate integration test uses temporary SQLite storage and a real standalone
worker to analyse the sample and generate parseable PDFs in both modes.
There is no workspace test or preview script. See the repository's
[validation guide](../../docs/validation.md) for appropriate checks.
