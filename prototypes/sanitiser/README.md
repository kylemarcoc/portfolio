# Sanitiser prototype

A standalone, dependency-free HTML/CSS/JavaScript design exploration. Open
[index.html](index.html) directly in a modern browser. No installation, build,
server or network access is required. It is separate from the monorepo apps and
is not included in their deployments.

The muted green, warm white and document-like typography keep attention on the
review task. The review screen has a findings list on the left, a document viewer
in the centre and an editable finding inspector on the right. Panels stack on
smaller screens. The template uses a light theme only.

## Walk through the template

1. Choose **Anonymisation** or **Redaction**, then continue. A simulated API
   creates a session ID before opening the upload screen. **Try with a sample
   PDF** also creates a session, then preselects a fictional sample document.
2. Choose or drop one PDF, up to 20 MB, or use the sample. **Upload & analyse**
   simulates upload and analysis, then opens review after all sample findings
   have returned. Nothing is sent to a server.
3. Search or filter findings, select an item, then use **Selected** or
   **Unselected** to save its edited value and toggle whether it is transformed.
   Selected applies the saved anonymisation or redaction value to the interactive
   sample preview. Unselected restores the original value. Use **Exclude** to
   keep the original value in the plan without applying a transformation. Each
   item includes its original value, sample location and sample confidence.
   Unsaved edits must be saved before proceeding. Drafts survive switching
   between findings. **Rescan document** retains saved edits and decisions for
   matching findings.
4. Continue to approval to inspect the full plan and acknowledge unselected
   findings. Approve the demo plan, then download the updated PDF or JSON review
   plan. The updated PDF is available for the built-in sample document; uploaded
   PDFs keep their original contents because their findings are simulated.

The interactive sample page has selectable highlights and zoom controls.
**View actual PDF** switches to the unchanged generated PDF in the browser's
native viewer. Uploaded PDFs use their unchanged native preview directly, with a
new-tab fallback. Native viewer availability depends on the browser. Findings on
uploaded files are explicitly labelled fixtures, not extracted data or real
locations. The final step can generate an updated copy of the built-in sample PDF:
selected findings use their saved anonymisation or redaction values, while
unselected and excluded findings keep their original values. The original sample
file and all uploaded PDFs remain unchanged.

**Demo controls**, in the footer, can fail the next simulated request or return
no findings on the next scan. Failures retain the current work and allow retry.
This covers session, upload, analysis, rescan and approval errors without a
backend. Settings are local to the current tab and consumed when used.

## Scope and integration

This is a workflow prototype, not a sanitisation tool. It does not extract text
from uploads or detect sensitive information. Updated-PDF export regenerates only
the fictional sample document from the selected values; it does not alter
uploaded PDFs, remove metadata or guarantee that a document is safe to share.
Approval and the downloadable JSON plan are local simulations. Original files
remain unchanged. Refreshing clears the session.

- [app.js](app.js): `fixture` holds sample findings; `mockApi` is the boundary
  for simulated session creation, upload, analysis and approval. `samplePdf`
  generates the fictional one-page PDF; `latestSamplePdf` creates its updated
  copy from selected findings.
- [styles.css](styles.css): design tokens are defined in `:root`; breakpoints
  adapt the three-column layout for tablet and phone widths.
- [index.html](index.html): page shell, workflow navigation, live announcements
  and demo controls.

When connecting a real service, replace the mock adapter with the supplied API
contract, use findings and document locations returned by that service, and
generate the final PDF through a proper sanitisation implementation. In
redaction mode, changing the label or drawing a black rectangle is insufficient
to remove the underlying content.

## Local checks

From the repository root, using the installed tools:

```powershell
node --check prototypes/sanitiser/app.js
npx.cmd --no-install prettier --check prototypes/sanitiser/index.html prototypes/sanitiser/styles.css prototypes/sanitiser/app.js prototypes/sanitiser/README.md
npx.cmd --no-install oxlint prototypes/sanitiser/app.js
```

For visual checks, open `index.html` at desktop and phone widths. Exercise both
modes, PDF validation, sample highlights, saving and excluding findings, rescan,
empty results, request failures and approval. Check keyboard access, visible
focus and reduced-motion behaviour.
