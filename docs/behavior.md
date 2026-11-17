# Behavior to preserve

Read this guide before changing application code or shared UI that affects
application behavior. See [AGENTS.md](../AGENTS.md) for the repository entry point
and other required guides.

- Do not register inactive routes (such as unregistered page components) or expose
  hidden sections incidentally while refactoring.
- Portfolio content lives in `apps/portfolio/src/routes/portfolioData.ts`.
- Portfolio routes are registered in `apps/portfolio/src/app/router/index.tsx`;
  the presence of a component under `src/routes` does not make it reachable.
- Portfolio header: show the profile name as a home link instead of section navigation.
  Keep the name, theme, and language controls available on both the home and not-found routes.
- Portfolio footer: show the profile and a translated “Powered By”
  label with React, React Hook Form, TypeScript, Vite, and Tailwind CSS badges.
- Keep English and Filipino UI translations in sync in each affected app's
  `src/app/locales` directory.
- Portfolio theme: follow the system until the user chooses a theme, persist that
  choice when storage is available, and tolerate unavailable local storage.
- Storefront fallbacks: `cartApi.getAllCarts` catches catalog request failures and
  resolves to an empty array. This follows the empty catalog path rather than
  Query's error state. A failed demo add/clear mutation still updates the local
  cart; add also shows the success toast. Preserve these behaviors and the stock
  limits unless explicitly changing the demo contract. Missing or sold-out products
  cannot be added; quantity updates remove a line when no stock remains. The cart resets on reload;
  it has no persistent cart, checkout, or payment flow.

The app-local locale resources and provider setup are the source of truth for
translated UI. Shared components expose labels and ARIA props but do not own
portfolio or storefront copy.

## Sanitiser

- Preserve both anonymisation and redaction modes, the built-in sample document,
  finding search and filters, editable replacement drafts, selected and excluded
  states, rescan retention, and explicit approval before creating an export.
- The browser uses an in-memory bearer token for a private server session. Uploads
  use authorized direct uploads to private cloud storage. The footer revokes the
  session and removes current files; inactive sessions expire after one hour.
  Scheduled cleanup revisits expired sessions to remove late uploads and job
  artifacts. See the [sanitiser guide](../apps/sanitiser/README.md#workflow-and-ownership)
  for signed URL lifetimes and physical deletion timing.
- The server accepts PDFs up to 20 MiB and 40 pages. It analyses selectable text
  with rules for email, phone, labelled names, addresses, and dates of birth. It
  does not run OCR or guarantee that every sensitive detail is detected. Keep the
  whole-document review and manual approval steps.
- The downloaded PDF is a flattened image copy. Selected matches receive the
  approved replacement or redaction; unselected and excluded matches keep their
  original appearance. The output does not preserve searchable text, interactive
  controls, or original metadata. The JSON review plan contains matched source text.
- Treat the sample and user PDFs alike in the backend. Do not suggest that files
  stay in the browser or that automatic matching establishes a document is safe to
  share.

## Interaction and accessibility

- Preserve loading, empty, error, disabled, and invalid states when changing UI.
  Keep controls usable with a keyboard and give fields and icon buttons accessible
  names. Associate validation messages with the affected field.
- Dialogs must keep an accessible title, initial focus, Tab/Shift+Tab containment,
  Escape dismissal, scroll locking, and focus restoration to the trigger. Shared
  dialogs render into `document.body`; verify their theme as well as their focus.
- Preserve responsive layouts and reduced-motion behavior. Portfolio reveal
  effects must keep content readable when reduced motion is requested or browser
  observation APIs are unavailable.
- Keep theme and language changes usable at narrow viewport widths. Shared UI
  uses `data-ui-theme` on the document root; the portfolio also maintains its
  `dark` class. The storefront currently presents a light theme.
