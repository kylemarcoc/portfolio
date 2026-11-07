# Sanitiser

This workspace hosts the sanitiser workflow at `/portfolio/sanitiser/` using
Next.js 16.4.5, the App Router, and a static export. GitHub Pages serves the
exported files; there is no server runtime or backend.

The interactive workflow reuses the standalone prototype's browser-only state
machine and styling. Its mount function runs in a Client Component effect and
releases its listeners, timers, and local PDF object URLs when the component is
removed. The original source remains in `prototypes/sanitiser/`.

The workflow still only simulates analysis and approval. It does not extract text
or redact uploaded PDFs. Uploaded documents remain local, and the updated PDF
download is available only for the fictional sample document.

At the repository root, run `npm run dev:sanitiser` and open
`http://localhost:3000/portfolio/sanitiser/`. Run `npm run build:sanitiser` to
write the static site to this workspace's `out/` directory.
