# Portfolio

A Vite + React single-page application (`@portfolio/site`) served at
`/portfolio/`. It presents Kyle Marco Cabiling's experience, skills, education,
résumé, and contact options in English and Filipino with light and dark themes,
and links from the footer to the standalone
[Tic Tac Toe](../tic-tac-toe/README.md) realtime demo at
`/portfolio/tic-tac-toe/`.

## Local development and checks

Run commands from the repository root (use `npm.cmd` if PowerShell blocks
`.ps1` launchers):

| Task       | Command                                         | Local URL                          |
| ---------- | ----------------------------------------------- | ---------------------------------- |
| Develop    | `npm run dev:portfolio`                         | <http://localhost:5173/portfolio/> |
| Test       | `npm run test:portfolio`                        | —                                  |
| Type-check | `npm run typecheck --workspace=@portfolio/site` | —                                  |
| Build      | `npm run build:portfolio`                       | —                                  |
| Preview    | `npm run preview`                               | <http://localhost:4173/portfolio/> |

Vite binds strictly to port `5173` for dev and `4173` for preview
([vite.config.ts](vite.config.ts)). Build before previewing. The portfolio runs
locally without an environment file.

## Source structure and conventions

- `src/app/`: bootstrap, [router](src/app/router/index.tsx) (declarative
  `BrowserRouter` with `basename={publicEnv.BASE_URL}`),
  [AppLayout](src/app/layout/AppLayout.tsx),
  [AppProviders](src/app/providers/AppProviders.tsx),
  [ThemeProvider](src/app/providers/ThemeProvider.tsx), `i18next` setup,
  [locale files](src/app/locales/), and global styles (`src/app/styles/globals.css`).
- `src/routes/`: page composition and colocated tests (`HomePage`,
  `NotFoundPage`), plus the localized Zod contact form schema in
  [contactFormSchema.ts](src/routes/HomePage/schemas/contactFormSchema.ts). Home
  sections live beside `HomePage`.
- `src/shared/`: app-local shared code independent of routes —
  [ErrorBoundary](src/shared/components/ErrorBoundary.tsx),
  [PageContainer](src/shared/components/PageContainer.tsx),
  [env.ts](src/shared/config/env.ts),
  [portfolio-data.ts](src/shared/content/portfolio-data.ts),
  [useScroll.ts](src/shared/hooks/useScroll.ts), and Zod-validated language and
  storage helpers in `src/shared/lib/`.

### App-specific rules to preserve

- **Bilingual translations (`en` / `fil`):** Update
  [src/app/locales/en.ts](src/app/locales/en.ts) and
  [src/app/locales/fil.ts](src/app/locales/fil.ts) together for every visible
  string, accessible label, validation error, and status announcement. Selected
  language persists in `localStorage` when available and defaults to English.
- **Theme parity:** [ThemeProvider](src/app/providers/ThemeProvider.tsx) follows
  the system color scheme until the user chooses a theme, persists the choice in
  `localStorage` when available (still working for the current session if
  storage is unavailable), and updates `data-ui-theme`, the `dark` class, and
  the browser `theme-color` meta tag.
- **Shell layout & navigation:** [AppLayout](src/app/layout/AppLayout.tsx)
  renders a skip-to-content link, `AppHeader`, the route outlet, and `AppFooter`,
  and scrolls to top on non-`POP` pathname changes without a hash while
  respecting `prefers-reduced-motion`. Header provides the home link plus theme
  and language controls on every route; footer links to `/portfolio/tic-tac-toe/`
  using standard cross-app navigation and shows the translated "Powered By"
  badges.
- **Hidden/inactive sections:** Keep inactive portfolio sections and
  selected-work links hidden unless explicitly asked to enable them.
- **Hero responsive portrait:** [HeroSection](src/routes/HomePage/HeroSection.tsx)
  reserves portrait dimensions and uses a tiny inline placeholder source at
  widths where the portrait is hidden. Verify narrow and wide asset requests
  when changing it.
- **Contact form:** [ContactSection](src/routes/HomePage/ContactSection.tsx)
  uses React Hook Form with a localized Zod schema resolver
  ([contactFormSchema.ts](src/routes/HomePage/schemas/contactFormSchema.ts)) and
  opens an encoded `mailto:` draft to the configured recipient (tested at
  `location.assign` in [HomePage.test.tsx](src/routes/HomePage/HomePage.test.tsx)).

## Deployment and release checks

The portfolio builds to `apps/portfolio/dist/` and is served at `/portfolio/` on
both GitHub Pages (with `index.html` copied to the site-level `404.html`
fallback) and Vercel services (see root [vercel.json](../../vercel.json) and
[.github/workflows/deploy.yml](../../.github/workflows/deploy.yml)).

When validating a release against the built or deployed app:

- Open `/portfolio/` directly and reload. Check the browser console and network
  panel for missing scripts, styles, images, or base-path errors.
- Open the résumé and verify portfolio images and contact links. Confirm
  inactive portfolio sections and selected-work links remain hidden.
- Switch between English and Filipino, toggle light/dark themes and confirm the
  preference persists on reload, and inspect narrow and wide layouts.
- Verify the footer cross-app link points to `/portfolio/tic-tac-toe/`.
- Open an unknown URL under `/portfolio/` and verify the portfolio `404.html`
  fallback renders cleanly.
