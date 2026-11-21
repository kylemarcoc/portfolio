# Feature-to-App Migration Playbook

Use this playbook for **Mode B** — creating a new standalone workspace under `apps/<name>` based on an existing feature in another app (for example, `apps/portfolio/src/features/<feature>/`).

**Core principle**: Decouple scaffolding from migration. First create a **bare, contract-driven app** using [Vite app scaffold](./vite-app-scaffold.md) or [Next.js app scaffold](./nextjs-app-scaffold.md), then pull in **only** the target feature and the exact opt-in capabilities it depends on. Never copy the source app's full shell, unrelated routes, global CSS, or legacy quirks.

## 1. Confirm migration strategy and source-app disposition

Establish these decisions with the user before moving or deleting any files:

| Strategy           | New app (`apps/<name>`)                                                | Source app (`apps/<source>`)                                                                                           |
| ------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Extract & Move** | Becomes the sole owner of the feature, its tests, and its feature deps | Removes the feature folder, unused feature-only deps, dead locale keys, and unused env vars; applies agreed route plan |
| **Clone & Evolve** | Receives a clean, decoupled copy as an independent starting baseline   | Stays completely untouched (no cross-app imports introduced between the two apps)                                      |

For **Extract & Move**, confirm what happens to the source app's existing route and links:

1. **Remove completely**: Delete the route entry, navigation links, and route tests in the source app.
2. **Replace with cross-app link**: Remove the embedded route and update source navigation/footer links to point to the new app's public URL using standard browser navigation (`<Link href="...">` from `@portfolio/ui` or `<a>`).
3. **Keep a handoff or redirect**: Retain a minimal route/handoff pointing users to the new standalone app URL.

## 2. Audit source feature coupling before editing

Inspect the source feature and every consumer referencing it, recording a concrete disposition for each item:

1. **Feature modules and tests**: List everything under `apps/<source>/src/features/<feature>/` and its owning route wrapper (for example, `src/routes/<FeaturePage>/` or `src/app/<route>/`).
2. **App-local shared imports (`@/shared/*`, `@/lib/*`, `@/server/*`)**:
   - **Never** import from another app under `apps/*`.
   - For each shared helper or component the feature imports, choose one:
     - Inline or copy a minimal local version into the new app.
     - Promote it to `packages/ui` (`@portfolio/ui`) **only** if it is genuinely domain-independent UI with concrete cross-app reuse (following `packages/ui/README.md` with colocated tests and Storybook stories).
3. **Providers and app shell**: Check whether the feature relies on `ThemeProvider`, `ToastProvider`, `I18nextProvider`, `QueryClientProvider`, or router context (`useSearchParams`, `useInRouterContext`). Activate only the matching opt-in capabilities in the new app.
4. **Translations / copy**:
   - Identify every translation key referenced by the feature (e.g., `useTranslation()` keys in `apps/portfolio/src/app/locales/en.ts` and `fil.ts`).
   - Decide with the user whether the new app keeps bilingual `en`/`fil` locales or simplifies to English-only copy.
   - In **Extract & Move**, remove feature-only keys from **both** `en.ts` and `fil.ts` in `apps/portfolio` together so locales remain in sync.
5. **Environment variables and secrets**: Inventory `VITE_*`, `NEXT_PUBLIC_*`, or server env vars read by the feature. Create `apps/<name>/.env.example` for them, and remove feature-only entries from the source app's `.env.example` in Extract & Move mode.
6. **Public assets and styles**: Move or copy only icons, images, audio, or CSS Modules used by the feature. Verify Tailwind `@source` and `@portfolio/ui` motion/theme tokens work without inheriting the source app's custom stylesheet rules.
7. **Workspace dependencies**: Identify packages in `apps/<source>/package.json` needed by the feature (for example, `@supabase/supabase-js`, `lucide-react`, `zod`). Add them to `apps/<name>/package.json` using the same locked ranges. In Extract & Move mode, remove a dependency from `apps/<source>/package.json` **only** after verifying no other file in `apps/<source>` imports it.
8. **Source-app references**: Search `apps/<source>` for every import of `@/features/<feature>`, route path, footer/header link, and test referencing the feature.

## 3. Cross-stack promotion adjustments

When the new app uses a different stack than the source feature (for example, promoting a Vite client feature into a Next.js App Router app to add server APIs or persistence):

- **Navigation & URL state**: Replace `react-router-dom` hooks (`useSearchParams`, `useNavigate`, `LinkButton`) with `next/navigation` (`useSearchParams`, `useRouter`), `next/link`, or Server Component `searchParams`.
- **Client vs. server boundaries**: Add `'use client'` to interactive feature components and hooks; move secret-bearing or persistent operations into `src/server/` (`import 'server-only';`), Route Handlers, or Server Actions validated with Zod 4.
- **Naming & tests**: Match the target stack's conventions (Next.js kebab-case feature filenames if adopting `apps/sanitiser` style; add `// @vitest-environment jsdom` to component/hook test files when Vitest defaults to Node).

## 4. Execute and verify both workspaces

1. Scaffold the bare target workspace first, turning on only the opt-in capabilities identified in step 2.
2. Move (Extract & Move) or copy (Clone & Evolve) the feature files, colocated tests, route wrapper logic, assets, and opted-in locale/env files into `apps/<name>/`.
3. Update internal paths, public base paths, and route composition so `apps/<name>/` builds and passes tests cleanly on its own.
4. In **Extract & Move**, apply the agreed cleanup in `apps/<source>/`: remove migrated files, unused dependencies, dead locale keys, and stale tests; update navigation/routes cleanly.
5. Verify **zero** cross-app imports exist and run lint, typecheck, tests, and build across **both** `apps/<name>` and `apps/<source>` (plus `@portfolio/ui` and `@portfolio/storybook` if any UI was promoted).
