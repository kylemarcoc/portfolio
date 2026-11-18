# Sanitiser

A Next.js App Router PDF workflow at `/portfolio/sanitiser/`, deployable in the
repository's combined Vercel services project or as a separate Vercel project.
Supabase provides PostgreSQL and private
object storage; Inngest invokes retryable analysis/export jobs and scheduled
cleanup on the app's Node.js endpoint. No local database, persistent filesystem,
worker thread, or always-running process is required.

## Workflow and ownership

The browser holds an anonymous session's opaque bearer token in memory. Server
Actions validate inputs and authorize each operation. The server stores only its
hash. Sessions expire after one hour of inactivity.

Uploads use three requests: authorize a signed, insert-only upload URL; send the
PDF directly to private Supabase Storage; finalize using the session token. The
server verifies the actual size and PDF header before analysis. PDFs do not pass
through Vercel's request body. Page previews and exports are authorized before the
server issues a 60-second signed download URL; the browser fetches the bytes
directly from Storage without sending the session token there. Previously issued
download URLs remain capabilities until they expire or the object is removed.

Both anonymisation and redaction preserve the sample PDF, findings filters,
editable replacements, selected/excluded states, rescan retention, and explicit
approval. A PostgreSQL function locks the owning session for every state
transition, so stale reviews cannot overwrite an approval. Jobs are persisted
before events are sent; retrying after a send failure reuses the same pending job.
Job completion is idempotent and checks the current document and revision.
Superseded exports cannot obtain new download URLs.

Clear-session revokes access first and deletes existing objects. Inngest cleanup
runs every five minutes and retries failures. Expired session records remain as
tombstones for three additional hours so cleanup can catch late uploads from
previously issued signed upload URLs and files from in-flight jobs. Physical
deletion depends on scheduled cleanup running successfully; it is not guaranteed
at an exact deadline. Removal of a document deletes its current objects; abandoned
or late uploads are also collected when the session expires.

## Source structure

- `src/app/`: page, layout, binary-file authorization/upload metadata routes,
  and the signed Inngest webhook.
- `src/features/workflow/`: components, React hook, browser transport in
  `client.ts`, validated actions, private queries, use cases, session persistence,
  and durable jobs.
- `src/server/db.ts`: server-only Supabase database and storage client.
- `src/server/jobs.ts`: Inngest client.
- `src/server/integrations/pdf-engine.mjs`: PDF extraction and flattened export,
  independent of persistence and job transport.
- `supabase/schema.sql`: tables, private bucket, grants, and transactional state
  transitions. Anonymous and authenticated Supabase roles have no table or RPC
  access; only the backend's service-role key can operate on workflow data.
- `.env.example` and `vercel.json`: configuration template and standalone-project
  build settings. The combined services project uses the root `vercel.json`.

## Deploy on Vercel

1. Create a **Supabase Free** project. Run
   [supabase/schema.sql](supabase/schema.sql) in its SQL editor. Confirm that the
   `sanitiser-private` bucket is private. No public Storage policies are needed.
   This initializes a fresh cloud backend; it does not migrate old local sessions.
2. Create an **Inngest Free** account/app and obtain its event and signing keys.
   Use a dedicated production environment. Use separate Supabase projects and
   Inngest environments for previews to keep their data and events isolated.
3. For the combined project, follow the repository's
   [Vercel services setup](../../docs/architecture.md#vercel-services), then continue
   with step 4 below. For a standalone sanitiser deployment, import this Git
   repository into Vercel as a **new project** with:
   - Framework: **Next.js**.
   - Root Directory: **apps/sanitiser**.
   - Enable **Include source files outside of the Root Directory** so the shared
     `packages/ui` and root lockfile are available.
   - Node.js: **22.x**, on a supported current patch release.
   - The committed `vercel.json` runs installation and the filtered Turbo build
     from the repository root; output remains `.next` relative to this app.
4. Add these **server-only** environment variables to the production deployment:

   | Variable                    | Value                                                           |
   | --------------------------- | --------------------------------------------------------------- |
   | `SUPABASE_URL`              | Your Supabase project URL                                       |
   | `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service-role key; never a browser/public variable |
   | `INNGEST_EVENT_KEY`         | Your Inngest environment's event key                            |
   | `INNGEST_SIGNING_KEY`       | Its signing key for webhook verification                        |

   Do not set `INNGEST_DEV` on Vercel. Keep secrets out of Git, browser code,
   `NEXT_PUBLIC_*` variables, and build logs. Builds do not require these values;
   live workflow operations do.

5. Deploy. In Inngest, sync the production app endpoint:

   `https://your-project.vercel.app/portfolio/sanitiser/api/inngest/`

   Confirm that **process-pdf** and **cleanup-private-sessions** are registered.
   Use an endpoint reachable by Inngest; Vercel Deployment Protection must not
   block its requests. A successful build alone does not register the jobs.

6. Open `https://your-project.vercel.app/portfolio/sanitiser/`. Run the sample in
   both modes; select findings, save edits, rescan, approve, view previews, and
   download the PDF and JSON plan. Check cross-session rejection, clear-session,
   and the scheduled cleanup logs. Test a PDF larger than 4.5 MB to verify that
   uploads and downloads bypass Vercel Functions.
7. If retaining GitHub Pages, set its repository Actions variable
   `SANITISER_PUBLIC_URL` to the full production app URL above. The existing
   handoff generator will redirect there.

No SPA catch-all rewrite belongs in this Next.js service. The combined project
routes its full base path to Next.js. Standalone deployment can coexist with the
portfolio's GitHub Pages deployment.

## Local development and checks

Run commands from the repository root. Copy [.env.example](.env.example) to
`apps/sanitiser/.env.local`, configure a development Supabase project initialized
with the schema, and enable `INNGEST_DEV=1`. Start the app with
`npm run dev:sanitiser`. In another terminal, run the Inngest dev server:

```sh
npx inngest-cli@latest dev -u http://localhost:3000/portfolio/sanitiser/api/inngest/
```

That command downloads the external development CLI; it is not a repository
dependency. Configure production event/signing keys only in the production host.

| Task            | Command                                              |
| --------------- | ---------------------------------------------------- |
| Develop         | `npm run dev:sanitiser`                              |
| Test            | `npm run test --workspace=@portfolio/sanitiser`      |
| Type-check      | `npm run typecheck --workspace=@portfolio/sanitiser` |
| Build           | `npm run build:sanitiser`                            |
| Start built app | `npm run start --workspace=@portfolio/sanitiser`     |

Tests run the production SQL against embedded PostgreSQL (PGlite) and the real
PDF engine in both modes. They substitute cloud transport and event delivery,
so they do not require accounts or secrets. Live storage, webhook signatures,
Vercel's Linux runtime, and provider quotas still need deployment smoke checks.

The optional Dockerfile remains usable for a Node.js host with the same cloud
environment variables and Inngest endpoint registration; it no longer needs a
persistent local volume. Build it from the repository root with
`docker build -f apps/sanitiser/Dockerfile -t portfolio-sanitiser .`.

## Limits and free-tier expectations

The app accepts PDFs up to 20 MiB and 40 pages, with per-page and total rendered
pixel limits. The private bucket also caps individual generated images/PDFs at
20 MiB; unusually large exports can fail. PDF processing runs within a single
300-second Vercel invocation, with two retries and one concurrent PDF job.
Inngest orchestrates retries but does not remove Vercel's compute limits. Heavy
documents may need smaller limits, processing split into steps, or paid capacity.

The engine analyses selectable text using rules for emails, phone numbers,
labelled names, postal addresses, and dates of birth. It does not perform OCR or
guarantee detection of every sensitive detail. Review the whole document.
Exports are rebuilt from page images, without searchable text, interactive forms,
or original PDF metadata. Unselected and excluded findings retain their original
appearance. The JSON review plan contains original matched text.

The server renderer bundles PDF.js standard fonts for previews and exports and
registers a bundled font for match measurements and replacement text rather than
relying on fonts installed on the host. Extraction preserves PDF.js line-break
markers so address findings stay on their own rows. After deploying a rendering fix,
rescan existing documents to regenerate stored previews and approve a new export;
previously generated files are not rebuilt automatically.

Completed analysis polls reload the session revision after reading the job so a
job finishing during a poll does not leave the review with an outdated revision.

A small personal demo may fit free plans; no zero-cost guarantee is implied.
Checked November 8, 2026: [Supabase Free](https://supabase.com/pricing) includes
500 MB database storage and 1 GB file storage, and can pause after one week of
inactivity. [Inngest Free](https://www.inngest.com/pricing) includes 50,000 monthly
executions; each run plus its single step uses two executions. Five-minute
cleanup alone uses about 17,280 executions per 30 days before retries.
[Vercel Hobby](https://vercel.com/docs/plans/hobby) is for personal,
non-commercial use and has compute/traffic quotas. Storage egress, previews,
repeated rescans, queued work, and polling also consume provider allowances.

This is a portfolio demo with anonymous capability sessions, not login accounts.
It does not include public-service abuse controls. Account creation, provider
configuration, secrets, SQL initialization, and live deployment remain operator
steps; they are not performed by a local build.
