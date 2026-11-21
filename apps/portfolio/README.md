# Portfolio

A Vite + React single-page application (`@portfolio/site`) served at
`/portfolio/`. It presents Kyle Marco Cabiling's experience, skills, education,
résumé, and contact options in English and Filipino with light and dark themes,
and includes Tic Tac Toe with solo AI play and optional online multiplayer
powered by Supabase Realtime.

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
([vite.config.js](vite.config.js)). Build before previewing.

### Environment configuration

Portfolio and Tic Tac Toe solo AI mode run locally without an environment file.
To enable Tic Tac Toe online multiplayer with Supabase Realtime, copy
[.env.example](.env.example) to `apps/portfolio/.env.local` and set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (`VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY` from
  Supabase Connect snippets is also supported)

Treat all `VITE_*` variables as public client build values; keep secret and
service-role keys server-side. The committed Turbo build inputs and GitHub Pages
workflow omit these variables; the Vercel portfolio service calls its workspace
build directly and can receive them as build environment variables.

## Source structure and conventions

- `src/app/`: bootstrap, [router](src/app/router/index.tsx) (declarative
  `BrowserRouter` with `basename={import.meta.env.BASE_URL}`),
  [AppLayout](src/app/layout/AppLayout.tsx),
  [ThemeProvider](src/app/providers/ThemeProvider.tsx), `i18next` setup,
  [locale files](src/app/locales/), and global styles (`src/app/styles/globals.css`).
- `src/routes/`: page composition and colocated tests (`HomePage`,
  `TicTacToePage`, `NotFoundPage`). Home sections live beside `HomePage`.
- `src/features/tic-tac-toe/`: self-contained game feature exposing its public
  [entry point](src/features/tic-tac-toe/index.ts), UI components, reducer hook,
  rules, protocol guards, Supabase Realtime adapter, and tests.
- `src/shared/`: app-local shared code independent of features —
  [PageContainer](src/shared/components/PageContainer.tsx),
  [portfolio-data.ts](src/shared/content/portfolio-data.ts), and language and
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
  and language controls on every route; footer links to `/tic-tac-toe` and shows
  the translated "Powered By" badges.
- **Hidden/inactive sections:** Keep inactive portfolio sections, selected-work
  links, and the header link to Tic Tac Toe hidden unless explicitly asked to
  enable them. Tic Tac Toe remains reachable from the footer and direct URL
  (`/portfolio/tic-tac-toe`).
- **Hero responsive portrait:** [HeroSection](src/routes/HomePage/HeroSection.tsx)
  reserves portrait dimensions and uses a tiny inline placeholder source at
  widths where the portrait is hidden. Verify narrow and wide asset requests
  when changing it.
- **Contact form:** [ContactSection](src/routes/HomePage/ContactSection.tsx)
  uses React Hook Form with inline field rules and opens an encoded `mailto:`
  draft to the configured recipient (tested at `location.assign` in
  [HomePage.test.tsx](src/routes/HomePage/HomePage.test.tsx)).

## Tic Tac Toe architecture and security

- **State and storage:**
  [useTicTacToeGame](src/features/tic-tac-toe/hooks/useTicTacToeGame.ts) uses a
  reducer for solo AI and online room state plus effects for Realtime
  subscriptions and Web Storage. Mode (`online` / `single`), bot difficulty,
  sound, and player preferences use `localStorage`. Active online room, board,
  and match history use tab-scoped `sessionStorage` to support reload reconnect;
  leaving or switching modes clears the room session.
- **URL invite state:**
  [TicTacToePage](src/routes/TicTacToePage/TicTacToePage.tsx) reads the `room`
  search parameter, stages invites for explicit join confirmation (or resumes a
  matching saved room session on reload), and replaces the URL when setting or
  clearing the room code while preserving unrelated query parameters.
- **Realtime adapter and trust boundary:**
  Solo AI runs locally with no network calls. Online mode dynamically imports
  `@supabase/supabase-js` inside
  [supabase-realtime.ts](src/features/tic-tac-toe/api/supabase-realtime.ts) when
  a configured lobby or room connection starts. Lobby Presence lists public
  rooms; Room Presence tracks players; Broadcast sends moves, rounds, profile
  updates, and snapshots. Incoming payloads are validated from `unknown` by
  [online-protocol.ts](src/features/tic-tac-toe/utils/online-protocol.ts),
  pending channel removals are serialized per topic, and the hook disconnects on
  `pagehide` and reconnects on `pageshow`. Channels are unauthenticated public
  game channels: treat room codes, player names/colors, and messages as public
  data, and never put credentials or sensitive data into invites, profiles, or
  Realtime payloads.
- **Tests:** Unit, hook, adapter, and route suites use Vitest (`jsdom`),
  explicit Vitest imports, `afterEach(cleanup)`, and injected transport doubles
  so tests run without a live Supabase project.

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
- Open and reload `/portfolio/tic-tac-toe`. Verify solo AI play and difficulty
  switching work locally. With Supabase Realtime configured, use two browser
  contexts to verify public room discovery, invite joins, moves, profile
  updates, and reload reconnect. Without Supabase configured, verify online mode
  shows its configuration message while solo AI stays playable.
- Open an unknown URL under `/portfolio/` and verify the portfolio `404.html`
  fallback renders cleanly.
- Verify dialog keyboard navigation (Escape dismissal, Tab wrapping, focus
  restoration) on interactive modals such as the join-room dialog.
