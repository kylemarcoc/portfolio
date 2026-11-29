# React App Guardrails

Actionable guardrails for React web applications in this monorepo. Follow each workspace's established tooling, conventions, README rules, and root lockfile first ([AGENTS.md](../../AGENTS.md#react-projects)).

## Technology guardrails

| Technology      | Owns                                                                                                                   | Guardrail doc                            | Primary skill                                                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Architecture    | Feature-first boundaries, one-way dependency DAG, thin routes, hook/helper placement, barrel restraint, monorepo rules | [architecture.md](architecture.md)       | [Project Architecture](../../.agents/skills/react-web-engineering/references/project-architecture.md)                           |
| React           | Rendering, components, custom hooks, local UI/workflow state, error boundaries                                         | [react.md](react.md)                     | [React Web Engineering](../../.agents/skills/react-web-engineering/SKILL.md)                                                    |
| TypeScript      | Static types, strictness, file extensions, event/ref contracts                                                         | [typescript.md](typescript.md)           | [React Web Engineering](../../.agents/skills/react-web-engineering/SKILL.md)                                                    |
| Tailwind CSS    | Utility styling, shared `@portfolio/ui` design tokens, responsive rules, focus/motion styles                           | [tailwind-css.md](tailwind-css.md)       | [React & Tailwind](../../.agents/skills/react-web-engineering/references/react-and-tailwind.md)                                 |
| React Hook Form | Unsaved form drafts, field state, dirty tracking, submission lifecycle                                                 | [react-hook-form.md](react-hook-form.md) | [State, Requests & Forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md#react-hook-form)    |
| Zod             | Runtime validation & type inference at untrusted/external boundaries                                                   | [zod.md](zod.md)                         | [Project Architecture](../../.agents/skills/react-web-engineering/references/project-architecture.md#standard-folder-locations) |

## State and data ownership

Give every piece of state **one** clear owner. Never mirror the same source of truth across two layers unless initializing an editable draft from external defaults ([State, requests, and forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md)).

| Value kind                                                                        | Single owner                                                                                                                 |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Ephemeral UI or local workflow state                                              | Local [React](react.md) state (`useState` / `useReducer`) and narrowly scoped Context (`ThemeProvider`, `ToastProvider`)     |
| Shareable navigation or room-invite state                                         | Router (`@portfolio/site`) and URL search params (`?room=` in `@portfolio/tic-tac-toe`)                                      |
| Realtime multiplayer room/lobby sync and external transport                       | Dedicated feature `api/` transport adapters (`@supabase/supabase-js` Realtime in `@portfolio/tic-tac-toe` or native `fetch`) |
| Unsaved form inputs, dirty state, and submit errors                               | [React Hook Form](react-hook-form.md)                                                                                        |
| Runtime contract validation (forms, URL, Web Storage, env, Realtime/API payloads) | [Zod](zod.md) schemas and explicit boundary parsers                                                                          |

If an authorized architecture change ever introduces dedicated cross-feature client stores or remote server-cache libraries, follow [State, requests, and forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md) rather than mixing overlapping state owners.

## Cross-cutting app guardrails

### Architecture and naming

- **Enforce unidirectional feature-first boundaries (`app` / `routes` -> `features` -> `shared`).** Keep routes thin, isolate vertical business capabilities inside `features/<feature>/` (`components/`, `api/`, `schemas/`, `hooks/`), keep `shared/` strictly domain-agnostic (Rule of Three), compose cross-feature workflows upward in `routes/`, avoid `shared/` `index.ts` mega-barrels, and enforce import boundaries via [`.oxlintrc.json`](../../.oxlintrc.json) (`no-restricted-imports`, `import/no-cycle`) ([architecture.md](architecture.md), [Project architecture](../../.agents/skills/react-web-engineering/references/project-architecture.md#standard-folder-locations)).
- **Follow consistent naming:** `kebab-case` for feature directories (or existing `PascalCase` route folders in `apps/portfolio/src/routes/`), `PascalCase` for component files (`ProfileForm.tsx`), `use*` for custom hooks (`useScroll.ts`), `.tsx` only when JSX is present and `.ts` otherwise, `on*` for callback props, `handle*` for local handlers, and colocated tests matching their subject (`HomePage.test.tsx`).
- **Verify cross-module blast radius** via `npm run typecheck` (`tsc --noEmit`) and explicit import tracing rather than assuming text search caught every barrel, workspace export, or alias consumer ([Navigate the codebase](../../RULES.md#navigate-the-codebase)).

### Dependencies, modern imports, and lockfiles

- **Never leave unpinned floating ranges without a committed lockfile.** Resolve latest compatible stable releases during scaffolding or authorized upgrades and keep the root `package-lock.json` authoritative during routine changes ([Dependency versions](../../.agents/skills/react-web-engineering/references/dependency-versions.md)).
- **Verify `peerDependencies`, `engines`, and release notes** before accepting npm `latest` tags, and keep `react`, `react-dom`, `@types/react`, and `@types/react-dom` aligned across workspaces.
- **Avoid deprecated imports and APIs:** inspect installed `.d.ts` / type definitions for `@deprecated` when adding or copying imports, prefer supported replacements for the installed major version, and isolate unavoidable exceptions (such as a React class `Component` Error Boundary) in one shared wrapper.
- **Respect lint boundary and deprecation rules:** preserve Oxlint rules in [`.oxlintrc.json`](../../.oxlintrc.json) (and type-aware `@typescript-eslint/no-deprecated` / `no-restricted-imports` where ESLint is used), and **never disable** architectural or deprecation rules via inline suppression comments or config overrides.

### Accessibility and UI restraint

- **Start with semantic native HTML:** `<button type="button">` for non-submit actions (`type="submit"` inside forms), `<a href>` for navigation, `<label>` associated with every control, and accessible names on icon-only controls ([React Web Accessibility](../../.agents/skills/react-web-accessibility/SKILL.md)).
- **Target WCAG 2.2 Level AA** by default when no stricter project target is specified: verify logical keyboard Tab order, visible `focus-visible:` outlines on interactive controls, modal focus trapping and return-on-close, `aria-invalid`/`aria-describedby` form errors, and `prefers-reduced-motion` (`motion-reduce:`) support.
- **Preserve intentional visual creativity (never impose blanket styling bans):** when extending an existing app, reuse `@portfolio/ui` design tokens, palette, and typography across both light and dark themes; on greenfield or brand screens, establish a coherent visual direction with a clear typographic scale, deliberate palette, focal hierarchy, and purposeful motion (`motion-reduce:`). Do **not** impose blanket bans on gradients, blur, shadows, or custom brand colors when they reinforce hierarchy and legibility.
- **Prevent structural, functional, and copy AI-slop:** omit unrequested KPI summary strips, fake sparklines/charts, card-in-card nesting clutter, and decorative placeholder widgets on functional screens; never ship dead/no-op controls (`onClick={() => {}}`, `href="#"`, or non-working filter inputs); keep at most one clear primary CTA emphasis per section or form; apply `tabular-nums` to aligned numeric metrics and tables; prevent mobile horizontal overflow (`flex-wrap`, `min-w-0`); and write realistic bilingual (`en`/`fil`) domain copy without `Lorem ipsum`, `John Doe`, `Acme Corp`, marketing hype (`"Supercharge your workflow"`, `"Seamless"`), or gratuitous UI emojis unless domain-requested ([React UI Review](../../.agents/skills/react-web-ui-review/SKILL.md), [Maintain quality](../../RULES.md#maintain-quality)).

### Security, storage, and environment boundaries

- **Prefer React text rendering.** Never inject raw HTML (`dangerouslySetInnerHTML`) or render untrusted Markdown without a verified sanitizer covering the final render sink ([React Web Security](../../.agents/skills/react-web-security/SKILL.md)).
- **Validate navigation and redirects:** require `http:` / `https:` protocols (plus `rel="noopener noreferrer"` for untrusted external links) and restrict internal redirects or callbacks to an explicit allowed-origin list—always reject `javascript:` and `data:` URLs.
- **Protect credentials, env config, and browser storage:** validate public client env vars (`import.meta.env` / `VITE_*`) at startup or transport boundaries ([Zod](zod.md)), never expose server or service-role secrets in client bundles or public env prefixes, parse `localStorage`/`sessionStorage` via Zod `safeParse` (or explicit guards) with `DOMException` handling, and treat public Realtime channels as untrusted public inputs.

### No silent failures and honest UI states

- **Forbid empty `catch {}` blocks and silent fallback masking** (such as `?? []` or mock defaults hiding transport or Zod parse failures); only explicit request cancellations (`AbortError`) or best-effort teardown during disconnect cleanup may exit quietly without surfacing an error.
- **Render explicit pending, empty, error, and recovery/retry states** for async workflows so users never mistake a failed load or disconnected channel for empty data.
- **Sanitize surfaced errors:** never expose raw stack traces, internal service URLs, API keys, tokens, cookies, or PII in UI error alerts, console logs, or public telemetry (preserving the underlying error via `{ cause }` for internal diagnostics).

### Testing, performance, bundle, and release readiness

- **Test at the narrowest reliable layer first:** Vitest unit tests for pure schemas/helpers/protocol parsers, Vitest + React Testing Library component/integration tests for loading/empty/error/recovery states, **Playwright** with role/label locators and isolated worker state for critical cross-page browser journeys, and **axe** for accessibility scans; use **Grafana k6** when load/concurrency risk requires stress testing ([React Web Testing](../../.agents/skills/react-web-testing/SKILL.md)).
- **Protect bundle size and layout stability (CLS `<= 0.1`):** code-split heavy routes, SDKs (such as dynamic `@supabase/supabase-js` import), charts, editors, and large modals, keep imports tree-shakeable (consume `@portfolio/ui` entry points cleanly and avoid `shared/` mega-barrels), inspect `vite build` output when adding dependencies, give media/skeletons explicit dimensions or `aspect-ratio`, and virtualize large lists (`@portfolio/ui/virtualized`) only when justified while preserving keyboard navigation.
- **Measure before optimizing:** establish a reproducible baseline in production builds with Chrome DevTools, React DevTools / `<Profiler>`, Lighthouse, or `web-vitals` (targeting 75th-percentile LCP `<= 2.5 s`, INP `<= 200 ms`, CLS `<= 0.1`) before adding caching or memoization ([React Web Performance](../../.agents/skills/react-web-performance/SKILL.md), [Web Vitals and profiling](../../.agents/skills/react-web-performance/references/measurement.md)).
- **Verify real deployment paths:** serve `index.html` as non-immutable while caching hashed assets, confirm GitHub Pages (`404.html` + staged subpaths) and Vercel Services (`vercel.json` prefix-stripping routes) resolve nested routes and assets cleanly without 404s, and verify light/dark themes and `en`/`fil` locales ([React Production Debugging](../../.agents/skills/react-web-production-debugging/SKILL.md), [React Release Verification](../../.agents/skills/react-web-release-verification/SKILL.md)).
