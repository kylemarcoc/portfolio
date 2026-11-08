# Sanitiser

This workspace hosts the sanitiser workflow at `/portfolio/sanitiser/` using
Next.js, the App Router, and a static export. The installed version is recorded in
the root [lockfile](../../package-lock.json). GitHub Pages serves the
exported files; there is no server runtime or backend.

The App Router page in `app/page.tsx` renders the client-side
`features/workflow/sanitiser-workflow.tsx` composition. The workflow keeps session
and interaction logic in `features/workflow/hooks/use-sanitiser-workflow.ts`, its
step screens and shared workflow chrome in `features/workflow/components/`, and
workflow state types in `features/workflow/types.ts`. Its sample data lives in
`data/sampleFindings.ts`, and `features/workflow/samplePdf.ts` creates the
fictional sample PDF locally. The workflow uses the shared `@portfolio/ui`
components and stylesheet; `app/globals.css` owns sanitiser-specific layout and
workflow styling while using the shared semantic palette tokens. Tailwind scans
the shared component sources. Shared UI owns the reusable button geometry,
field and panel styling, accent step progress, and document interaction defaults;
the sanitiser keeps workflow-specific size overrides. The document root sets
`data-ui-theme="light"` for shared UI tokens.
Next.js App Router remains responsible for routing; the shared router adapter
targets React Router and is not used by this app.

The workflow still only simulates analysis and approval. It does not extract text
or redact uploaded PDFs. Uploaded documents remain local, and the updated PDF
download is available only for the fictional sample document. Both modes support
finding review, edits, selection, exclusion, rescan, and a downloadable JSON review
plan. Refreshing clears the session. The demo controls can simulate a failed
request or an empty scan.

The 20 MB limit and PDF media-type check run in the browser and are demonstration
validation only. They do not inspect file signatures or make untrusted documents
safe. Object URLs are used for local previews and downloads; the app has no upload
endpoint.

At the repository root, run `npm run dev:sanitiser` and open
`http://localhost:3000/portfolio/sanitiser/`. Run `npm run build:sanitiser` to
write the static site to this workspace's `out/` directory.

| Task       | Root command                                         | Result                                            |
| ---------- | ---------------------------------------------------- | ------------------------------------------------- |
| Develop    | `npm run dev:sanitiser`                              | Starts Next.js with the configured base path      |
| Type-check | `npm run typecheck --workspace=@portfolio/sanitiser` | Generates route types, then runs TypeScript       |
| Build      | `npm run build:sanitiser`                            | Writes the static export to `apps/sanitiser/out/` |

There is no workspace test or preview script. Serve the export beneath
`/portfolio/sanitiser/` when checking built asset paths; serving `out/` directly
at `/` does not reproduce GitHub Pages. The root Vitest command does not test this
workflow. Use the sanitiser steps in the
[release checks](../../docs/deployment.md#release-checks) for manual validation,
and follow the [validation guide](../../docs/validation.md) for repository checks.
See [routing and deployment](../../docs/deployment.md) for the combined site.
