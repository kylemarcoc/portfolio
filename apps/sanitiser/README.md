# Sanitiser

This workspace hosts the sanitiser workflow at `/portfolio/sanitiser/` using
Next.js, the App Router, and a static export. The installed version is recorded in
the root [lockfile](../../package-lock.json). GitHub Pages serves the
exported files; there is no server runtime or backend.

The browser-only state machine lives in [app/prototype.js](app/prototype.js).
[app/sanitiser-prototype.tsx](app/sanitiser-prototype.tsx) mounts it in a Client
Component effect and releases its listeners, timers, and local PDF object URLs
when the component is removed. [app/globals.css](app/globals.css) owns the styling;
this app does not consume `@portfolio/ui` or Tailwind.

The workflow still only simulates analysis and approval. It does not extract text
or redact uploaded PDFs. Uploaded documents remain local, and the updated PDF
download is available only for the fictional sample document. Both modes support
finding review, edits, selection, exclusion, rescan, and a downloadable JSON review
plan. Refreshing clears the session. The demo controls can simulate a failed
request or an empty scan.

At the repository root, run `npm run dev:sanitiser` and open
`http://localhost:3000/portfolio/sanitiser/`. Run `npm run build:sanitiser` to
write the static site to this workspace's `out/` directory.

Run `npm run typecheck --workspace=@portfolio/sanitiser` from the repository root
to generate Next.js route types and check TypeScript. The JavaScript state machine
is not type-checked: `allowJs` is enabled, but `checkJs` is not. This workspace has
no test or preview script, and the root Vitest command does not test its workflow.
Use the sanitiser steps in the [release checks](../../docs/deployment.md#release-checks)
for manual validation, and follow the [validation guide](../../docs/validation.md)
for repository checks. Preview the export under its configured
`/portfolio/sanitiser/` base; see [routing and deployment](../../docs/deployment.md).
