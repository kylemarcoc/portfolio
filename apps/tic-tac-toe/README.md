# Tic Tac Toe

A standalone Vite + React single-page application (`@portfolio/tic-tac-toe`)
served at `/portfolio/tic-tac-toe/`. Play solo against a local AI opponent or
challenge another player online via Supabase Realtime with custom names, mark
colors, tile effects, sound synthesis, and live match history in English and
Filipino with light and dark themes.

## Local development and checks

Run commands from the repository root (use `npm.cmd` if PowerShell blocks
`.ps1` launchers):

| Task       | Command                                                | Local URL                                      |
| ---------- | ------------------------------------------------------ | ---------------------------------------------- |
| Develop    | `npm run dev:tic-tac-toe`                              | <http://localhost:5174/portfolio/tic-tac-toe/> |
| Test       | `npm run test:tic-tac-toe`                             | —                                              |
| Type-check | `npm run typecheck --workspace=@portfolio/tic-tac-toe` | —                                              |
| Build      | `npm run build:tic-tac-toe`                            | —                                              |
| Preview    | `npm run preview:tic-tac-toe`                          | <http://localhost:4174/portfolio/tic-tac-toe/> |

Vite binds strictly to port `5174` for dev and `4174` for preview
([vite.config.js](vite.config.js)). Build before previewing.

### Environment configuration

Solo AI mode runs locally without an environment file. To enable online
multiplayer with Supabase Realtime, copy [.env.example](.env.example) to
`apps/tic-tac-toe/.env.local` and set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (`VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY` from
  Supabase Connect snippets is also supported)

Treat all `VITE_*` variables as public client build values; keep secret and
service-role keys server-side. The [workspace Turbo config](turbo.json) tracks
Vite's production env files so changes invalidate the local build cache. The
GitHub Pages workflow runs without Supabase configuration. The Vercel
`tic-tac-toe` service builds the workspace directly and can receive the public
variables from its build environment.

## Source structure and conventions

- `src/app/`: bootstrap, [App](src/app/App.tsx) shell with header navigation
  back to `/portfolio/` and `?room=` URL sync,
  [ThemeProvider](src/app/providers/ThemeProvider.tsx), `i18next` setup,
  [locale files](src/app/locales/), and global styles
  (`src/app/styles/globals.css`).
- `src/features/tic-tac-toe/`: self-contained game feature exposing its public
  [entry point](src/features/tic-tac-toe/index.ts), UI components, reducer hook,
  rules, protocol guards, Supabase Realtime adapter, and colocated tests.
- `src/shared/lib/`: app-local language and Web Storage helpers shared between
  app bootstrap, theme/i18n providers, and game persistence.

### App-specific rules to preserve

- **Bilingual translations (`en` / `fil`):** Update
  [src/app/locales/en.ts](src/app/locales/en.ts) and
  [src/app/locales/fil.ts](src/app/locales/fil.ts) together for every visible
  string, accessible label, error, and status announcement. Selected language
  persists in `localStorage` (`portfolio-language`) when available and defaults
  to English.
- **Theme parity:** [ThemeProvider](src/app/providers/ThemeProvider.tsx) follows
  the system color scheme until the user chooses a theme, persists the choice in
  `localStorage` (`portfolio-theme`) when available (staying usable for the
  current session if storage is unavailable), and updates `data-ui-theme`, the
  `dark` class, and the browser `theme-color` meta tag.
- **State and storage:**
  [useTicTacToeGame](src/features/tic-tac-toe/hooks/useTicTacToeGame.ts) uses a
  reducer for solo AI and online room state plus effects for Realtime
  subscriptions and Web Storage. Mode (`online` / `single`), bot difficulty,
  sound, and player preferences use `localStorage`. Active online room, board,
  and match history use tab-scoped `sessionStorage` to support reload reconnect;
  leaving or switching modes clears the room session.
- **URL invite state:** [App](src/app/App.tsx) reads the `room` search
  parameter, stages invites for explicit join confirmation (or resumes a
  matching saved room session on reload), and replaces the URL via the History
  API when setting or clearing the room code while preserving unrelated query
  parameters and hashes.
- **Realtime adapter and trust boundary:** Solo AI runs locally with no network
  calls. Online mode dynamically imports `@supabase/supabase-js` inside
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
- **Tests:** Unit, hook, adapter, provider, and app integration suites use
  Vitest (`jsdom`), explicit Vitest imports, `afterEach(cleanup)`, and injected
  transport doubles so tests run without a live Supabase project.

## Deployment and release checks

The app builds to `apps/tic-tac-toe/dist/` and is served at
`/portfolio/tic-tac-toe/` on both GitHub Pages and Vercel services (see root
[vercel.json](../../vercel.json) and
[.github/workflows/deploy.yml](../../.github/workflows/deploy.yml)).

When validating a release against the built or deployed app:

- Open `/portfolio/tic-tac-toe/` directly and reload. Check the browser console
  and network panel for missing scripts, styles, favicon, or base-path errors.
- Switch between English and Filipino, toggle light/dark themes and confirm the
  preference persists on reload (and matches `/portfolio/`), and verify the
  header link back to `/portfolio/`.
- Verify solo AI play, difficulty switching, undo, and profile editing work
  locally without network requests.
- With Supabase Realtime configured, use two browser contexts to verify public
  room discovery, `?room=` invite joins, moves, profile updates, and reload
  reconnect. Without Supabase configured, verify online mode shows its
  configuration notice while solo AI stays playable.
- Verify dialog keyboard navigation (Escape dismissal, Tab wrapping, focus
  restoration) on interactive modals such as the join-room and confirmation
  dialogs.
