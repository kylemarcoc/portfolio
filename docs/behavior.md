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
  label with React, TypeScript, Vite, and Tailwind CSS badges.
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

## Sanitiser prototype

- Keep the sanitiser demo local to the current browser tab. Session creation,
  upload, analysis, rescan, and approval are simulated; uploaded PDFs are never
  sent to a server and their findings are fixtures rather than extracted data.
- Preserve both anonymisation and redaction modes, PDF type and 20 MB checks,
  sample-document flow, finding search and filters, editable drafts, selected and
  excluded states, rescan retention, approval acknowledgement, and request-failure
  controls.
- Only the built-in fictional sample can generate an updated PDF. Uploaded PDFs
  keep their original contents; the downloaded JSON plan must continue to label
  findings as simulated. Refreshing clears the current session.
- The 20 MB PDF limit and PDF media-type check are client-side demo validation,
  not a security boundary or proof that a file is a valid PDF.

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
