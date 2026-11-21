---
name: audit-performance
description: >-
  Audit, profile, and optimize runtime rendering, algorithmic complexity,
  bundle size, loading waterfalls, Core Web Vitals (LCP/INP/CLS), and
  server/job processing performance against docs/performance.md in this monorepo.
  Use when investigating slow routes, sluggish interactions, large bundles,
  O(n^2) hot paths, virtualization candidates, or lazy-loading boundaries; not
  for speculative memoization, routine UX cleanup (use enhance-feature),
  structural boundary migrations (use refactor-architecture), or security
  audits (use audit-security).
---

# Audit Performance

Measure and inspect a real user journey on a production build before optimizing it, then make the smallest evidence-backed change that addresses the measured bottleneck. Separate browser rendering, network transfer, and backend/job processing so every recommendation targets the true source of delay.

## 1. Establish mode and scope

1. Read `AGENTS.md` and `docs/performance.md` first.
2. Inspect the target workspace (`apps/*` or `packages/ui`: `package.json`, framework config such as `vite.config.*` or `next.config.*`, workspace `README.md` if present, and root `package-lock.json`).
3. Determine the execution mode:
   - **Mode A — Performance Audit (read-only default):** When asked to audit, profile, or identify performance bottlenecks in an app, route, feature, or shared component, inspect source, emitted production build output, and dependency graphs without editing files, and deliver prioritized, file-backed findings.
   - **Mode B — Evidence-Based Optimization:** When asked to optimize a confirmed bottleneck, establish a reproducible production-build baseline first, scope the smallest targeted fix, verify functional/accessibility/layout parity, and compare before-and-after measurements under matched conditions.
4. Preserve public contracts, routes, deployment base paths, theme parity, narrow-screen usability, keyboard accessibility, and `prefers-reduced-motion` behavior.

## 2. Load the performance checklist and relevant guides

Load [Performance audit checklist](./references/performance-audit-checklist.md) for concrete inspection checks, bundle/complexity red flags, and measurement commands. Consult `docs/` selectively when a finding crosses concerns:

- Profiling, complexity, rendering, virtualization, Core Web Vitals, and budgets: `docs/performance.md`
- State ownership, subscriptions, selectors, and React 19 Actions: `docs/state-management.md`
- Query keys, cancellation (`AbortSignal`), request concurrency, and storage transfers: `docs/api-design.md`
- Component composition, shared UI peer bounds, styling, and reduced motion: `docs/component-guidelines.md`
- Layering, build outputs, and deployment bases: `docs/architecture.md`
- Verification matrix and release checks: `docs/testing-strategy.md`

## 3. Audit across performance surfaces

Inspect only the surfaces relevant to the target scope using actual source and production build artifacts (never rely on stale profiling notes or assumptions):

1. **Bundle size, code splitting, and dependency weight:**
   - Run or inspect the production build output (`dist/` or `.next/`) to identify large entry chunks, heavy third-party imports, wide re-export barrels on hot entry paths, or namespace icon imports (`import * as Icons` instead of direct named imports from `lucide-react`).
   - Check root `package-lock.json` for duplicate large packages or heavy dependencies used for trivial operations.
   - Verify Vite 8 custom chunking uses `build.rolldownOptions` (never deprecated `build.rollupOptions`) and keep automatic chunking unless traces show concrete caching/loading gains.
   - In Vite + React Router declarative mode, verify deferred routes/features use module-scope `React.lazy` + `Suspense` with space-preserving fallbacks and error/stale-chunk recovery (`vite:preloadError`). In Next.js App Router, verify `'use client'` boundaries stay narrow, heavy server engines stay behind `import 'server-only';`, and optional heavy client widgets use `next/dynamic` or dynamic `import()`.
2. **React rendering, state subscriptions, and compiler readiness:**
   - Check for overly broad Context providers carrying fast-changing values, unindexed or broad store subscriptions (missing focused selectors or `useShallow`), or state-syncing `useEffect` chains that trigger cascading commits.
   - Verify render functions and hooks remain strictly pure (compiler-ready: no prop/state mutation or `ref.current` reads/writes during render).
   - Check for unmeasured `memo`/`useMemo`/`useCallback` clutter vs. genuinely expensive subtrees or calculations competing with urgent input (candidates for `useTransition`, `useDeferredValue`, or `<Activity>` in React 19.2+ apps—never inside `packages/ui` while its `react` peer floor is `^19.0.0`).
3. **Data structures, algorithmic complexity, and large collections:**
   - Hunt for accidental `O(n·m)` / `O(n²)` passes: `.find()`, `.includes()`, or `.indexOf()` inside loops/render maps; spreading arrays inside `reduce` (`[...acc, item]`); `shift`/`unshift` inside loops; or repeated full-collection recomputation on every keystroke.
   - Check whether large unbounded DOM lists should first be bounded/paginated at the API or virtualized via `@portfolio/ui/virtualized` (only when measurements justify it and the optional `@tanstack/react-virtual` peer is installed/approved).
4. **Network waterfalls, caching, assets, and Core Web Vitals (LCP, INP, CLS):**
   - Check for sequential `await` chains that can run concurrently with `Promise.all`, duplicate reads missing shared keys/deduplication, or missing `AbortSignal` cancellation on superseded reads.
   - Inspect images and fonts: missing reserved dimensions/aspect ratios (CLS), hidden responsive artwork still triggering network fetches on narrow viewports, eager loading of below-the-fold images, or lazy loading of the LCP element.
   - For server-backed binary/job workflows, separate upload, queue wait, execution, and download stages, verify direct signed storage transfers bypass serverless body limits, and check configured size/pixel/concurrency caps.

## 4. Optimize with matched evidence (Mode B only)

When implementing optimizations:

1. Record the baseline commit, target route/interaction, representative non-sensitive fixture, and baseline metrics (emitted bundle bytes, benchmark/test timings, or browser traces) before editing.
2. Apply the smallest targeted change that fixes the identified root cause:
   - Fix state scope, subscription granularity, or algorithmic complexity (`Map`/`Set` indexing) before reaching for memoization.
   - Keep authoritative state serializable; derive `Map`/`Set` indices during render (or `useMemo` when measured).
   - When adopting lazy boundaries or virtualization, preserve keyboard focus, accessible semantics, error/loading fallbacks, and reduced motion.
3. Add or update colocated Vitest regression tests ensuring behavior, edge cases, and accessibility remain intact (plus deterministic unit checks for indexed helpers or cancellation).
4. Re-run the exact same measurement on a fresh production build under identical conditions and report matched before/after numbers. If gains fall within noise, say so honestly rather than overstating impact.

## 5. Validate within repository guardrails

1. For **Mode B**, inspect the diff to confirm only intended files changed and format changed files only:
   `npx --no-install prettier --write <changed-files>`
2. Run read-only verification checks for the affected workspace—or the full repository CI suite (`lint`, `format:check`, `test`, `typecheck`, `build`) if `packages/ui`, shared exports, or root configs changed. Use `npm.cmd` and `npx.cmd` on Windows PowerShell if `.ps1` launchers are blocked.
3. **Approval gates**: Do not install new dependencies (including bundle analyzers or `@tanstack/react-virtual`), enable React Compiler, add CI performance gates, modify deployment configs, or commit/push without explicit user approval.
4. Clearly separate **measured production-build data** from **unverified live browser / Core Web Vitals / field telemetry** (LCP, INP, CLS, React Profiler traces) when a browser run was not executed.

## 6. Deliver findings and handoff

Report concisely in this order:

1. Scope audited/optimized, execution mode (Audit vs. Optimization), and target user journey.
2. Findings ranked by impact (`High`, `Medium`, `Low`) with exact file/line references, bottleneck mechanism, and concrete minimal fix (or applied change in Mode B).
3. Matched before-and-after measurements (conditions, build output sizes, timings, or run counts) for Mode B.
4. Files modified, regression tests added, and exact validation commands executed with observed results.
5. Unverified browser/runtime measurements (for example, live Chrome DevTools trace, Lighthouse, or field Web Vitals) and recommended follow-up (such as `enhance-feature`, `refactor-architecture`, or `sync-docs` if workspace README profiling notes changed).

## Skill boundaries

- Use **this skill** (`audit-performance`) to audit, profile, and apply evidence-based optimizations for bundles, rendering, algorithmic complexity, virtualization, loading waterfalls, assets, and server/job stages against `docs/performance.md`.
- Use `enhance-feature` for routine feature or component polish, UX edge states, and general cleanup without a performance investigation.
- Use `refactor-architecture` when structural layering, module ownership, or cross-feature boundaries must change.
- Use `audit-accessibility` for WCAG 2.2, keyboard/focus, ARIA, and reduced-motion audits or remediation.
- Use `audit-security` for trust boundaries, auth/session enforcement, input/URL validation, and CI/header security.
- Use `verify-release` for end-to-end built-app, routing, and deployment release checks.
- Use `sync-docs` when `docs/performance.md` or workspace READMEs need documentation synchronization after verified changes.
