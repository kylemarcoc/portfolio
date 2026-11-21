---
name: enhance-react-component
description: >-
  Improve, clean up, or incrementally enhance an existing React component in
  packages/ui or any app workspace under apps/. Use when asked to refine a
  component's props, TypeScript contracts, refs, hooks, composition, Tailwind
  styling, light/dark theme parity, accessibility, evidence-based render
  performance, colocated tests, or Storybook stories within its current owner;
  not for multi-module feature enhancements (use enhance-app-feature), building
  new features (use create-app-feature), or cross-module architectural refactors
  (use refactor-app-architecture).
---

# Enhance React Component

Deliver a **focused, contract-aware component improvement** within the component's existing owner while preserving behavior, accessibility, theme parity, and public APIs unless a change is explicitly requested.

## 1. Establish scope, owner, and contract

1. Read `AGENTS.md` and inspect the owning workspace (`package.json`, framework config, and nearby files), the target component, sibling modules, colocated tests/stories, and direct consumers (plus `packages/ui/README.md` if targeting `@portfolio/ui`).
2. Identify the workspace type and its conventions:
   - **Shared UI (`packages/ui`)**: Source-first primitives, semantic `--ui-*` tokens, Storybook stories, and strict peer isolation.
   - **Vite + React app (`apps/*`)**: Client SPA conventions, `PascalCase.tsx` components, and synchronized locale files when `i18next` is configured.
   - **Next.js App Router app (`apps/*`)**: Server vs. `'use client'` boundaries, existing workspace filename conventions, and Node vs. `jsdom` Vitest setup.
3. Classify the change as backwards-compatible vs. a public contract change (props, `ref` target, rendered element, exported types, or CSS override hooks). Clarify ambiguous UX or API expectations before editing.

## 2. Load component checklist and relevant guides

Load [Component enhancement checklist](./references/component-enhancement-checklist.md) for detailed audit criteria and verification commands. Consult `docs/` selectively by concern:

- Component design, props, refs, styling, accessibility, and Storybook: `docs/component-guidelines.md`, `packages/ui/README.md`
- TypeScript, naming, imports, and Prettier/Oxlint: `docs/coding-standards.md`
- Local state, derived values, and effect hygiene: `docs/state-management.md`
- Evidence-based rendering, memoization, and lazy loading: `docs/performance.md`
- Testing patterns and check selection: `docs/testing-strategy.md`

## 3. Plan the bounded component enhancement

Before editing, briefly define:

- **Concrete goal with file-level evidence**: What is being improved (cleanup, prop/ref contract, composition, accessibility, styling/responsiveness, render performance, or test/story coverage).
- **Public contract and consumer impact**: Props, refs, DOM semantics, and direct consumers that must stay intact or be updated together.
- **Theme, locale, and accessibility impact**: `data-ui-theme` support, reduced motion, keyboard/focus handling, and any localized copy updates required by the owning app.
- **Ownership boundary**: Confirm the component stays in its current location. Recommend promoting a component to `src/shared/` or `packages/ui` only for concrete reuse, and hand off to `refactor-app-architecture` if cross-module ownership or layering must change.
- **Files and verification**: Exact source, test, story, and README files to update, plus workspace checks to run.

## 4. Enhance the component incrementally

1. **Props, refs, and TypeScript contracts**:
   - Define named prop types for reusable contracts and base native wrappers on `ComponentPropsWithRef<'...'>` (when forwarding a ref) or `ComponentPropsWithoutRef<'...'>`.
   - Accept `ref` as a prop under React 19 (preserving any established `forwardRef` only where compatibility requires it) and preserve the underlying element the ref targets.
   - Use discrete `variant` and `size` options, discriminated unions for mutually exclusive modes, and explicit controlled vs. uncontrolled field ownership. Avoid `any` (`typescript/no-explicit-any`) and unguarded non-null assertions (`typescript/no-non-null-assertion`).
2. **Composition, hooks, and render purity**:
   - Follow the Rules of React: keep render and hooks pure, treat props as read-only, and call hooks unconditionally at the top level.
   - Compute derived values during render instead of mirroring props or state via `useEffect`; reserve effects for external synchronization with proper cleanup.
   - Split a component only when parts change independently, have distinct interaction contracts, or test more clearly on their own. Extract pure helpers or custom hooks only when they provide a clear interface or reuse.
   - Add `memo`, `useMemo`, or `useCallback` only when profiling or concrete evidence shows repeated expensive work.
3. **Styling, themes, and responsive layout**:
   - Reuse Tailwind CSS v4 utilities and semantic `--ui-*` / `ui-*` tokens; map typed variants to complete class strings or scoped CSS Modules (placed in `@layer components` when consumer Tailwind utilities should override defaults).
   - Document which element receives `className` and avoid conflicting utilities in one class list.
   - Verify narrow-to-wide responsive behavior, theme parity (`data-ui-theme` and any app-level dark class), and `prefers-reduced-motion` support.
4. **Accessibility and interactive states**:
   - Use native semantic controls (`<button type="button">`, `<a href>`, `<input>`, `<label>`) rather than clickable generic elements.
   - Provide visible field labels, accessible names on icon-only controls, `aria-hidden="true"` on decorative icons, `aria-invalid`/`aria-describedby` for validation messages, and `role="status"` / `role="alert"` for async announcements.
   - Preserve loading, empty, error, disabled, and invalid states; preserve modal focus trapping, Escape dismissal, and focus restoration when touching dialogs (`PopupDialog`).
5. **Workspace conventions and exports**:
   - Match the owning workspace's filename casing, keep Next.js `'use client'` directives accurate, and keep internal imports direct (never import the component's or feature's own `index.ts` barrel).
   - In `packages/ui`, keep optional peer integrations isolated (`@portfolio/ui/router`, `@portfolio/ui/virtualized`) and update `packages/ui/README.md` whenever public exports or contracts change.
   - In localized apps, update every configured locale file together for any copy or accessible label changes.

## 5. Update colocated tests and Storybook stories

1. Add or tighten colocated Vitest + React Testing Library tests exercising visible behavior, accessible roles/labels, keyboard/focus interactions, edge states (loading, disabled, invalid, error, empty), and ref/prop forwarding.
2. Match the owning workspace's test environment (`fireEvent` unless `user-event` is declared there, explicit `afterEach(cleanup)`, and `// @vitest-environment jsdom` in Node-default workspaces).
3. When enhancing a component in `packages/ui`, update its colocated `*.stories.tsx` (`@storybook/react-vite`, `tags: ['autodocs']`, typed args/controls, key states, and optional `play` assertions via `storybook/test`) and ensure Storybook builds cleanly.

## 6. Validate within repository guardrails

1. Review the diff to confirm only target component files, directly affected consumers, tests, stories, and required docs changed.
2. Format changed files only:
   `npx --no-install prettier --write <changed-files>`
3. Run read-only verification checks for the affected scope (use `npm.cmd` and `npx.cmd` on Windows if PowerShell blocks `.ps1` launchers). See [Component enhancement checklist](./references/component-enhancement-checklist.md) for exact commands; run the full CI suite whenever `packages/ui` or public exports change.
4. **Approval gates**: Do not install or upgrade dependencies, modify CI or deployment workflows unless requested, or commit, push, or deploy without explicit user approval.

## 7. Deliver concise handoff

Report in this order:

1. Component goal, owning workspace, and contract impact.
2. Files modified or created with a brief role for each.
3. Accessibility, theme, responsive, and locale/export checks applied.
4. Exact commands executed and observed results (plus any unrun browser/Storybook manual checks).
5. Remaining risks or recommended follow-up (for example, `enhance-app-feature`, `refactor-app-architecture`, or `sync-architecture-docs`).

## Skill boundaries

- Use **this skill** (`enhance-react-component`) to improve, clean up, or polish a single existing React component within its current owner.
- Use `enhance-app-feature` for multi-module improvements across an existing feature's hooks, state, adapters, schemas, and UI.
- Use `create-app-feature` to build and wire a brand-new user-facing feature or capability in an existing app.
- Use `refactor-app-architecture` when changing component/feature ownership, layering, or cross-module dependency boundaries.
- Use `sync-architecture-docs` when `docs/` needs synchronization after structural or public contract changes.
