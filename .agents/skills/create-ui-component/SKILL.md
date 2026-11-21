---
name: create-ui-component
description: >-
  Design, implement, test, document, and catalog a net-new shared UI primitive
  or layout component in packages/ui (@portfolio/ui) and Storybook. Use when
  asked to create a new reusable component, token-backed control, or optional
  peer subpath export in packages/ui; not for refining an existing component
  (use enhance-feature), building app-specific feature UI (use create-feature),
  or architecture-only refactoring (use refactor-architecture).
---

# Create UI Component

Build a **domain-independent, accessible, theme-aware shared component** in `packages/ui` (`@portfolio/ui`) with colocated Vitest tests, typed Storybook stories, clean public entry-point exports, and synchronized package documentation.

## 1. Verify shared-UI fit and entry point

1. Read `AGENTS.md`, `packages/ui/README.md`, `packages/ui/package.json`, `packages/ui/tsconfig.json`, and `docs/component-guidelines.md`.
2. Confirm the component genuinely belongs in `@portfolio/ui`:
   - It must contain **zero** app-specific copy, translations (`i18next`), feature business rules, data fetching, or app routing assumptions.
   - If the UI is coupled to one app's domain or lacks cross-workspace reuse, stop and recommend `create-feature` (or app-local `src/shared/components/`) instead.
3. Determine the owning public entry point in `packages/ui/package.json`:
   - `@portfolio/ui` (`packages/ui/src/index.ts`): Core primitives with **no** optional peer dependencies.
   - `@portfolio/ui/router` (`packages/ui/src/components/LinkButton/index.ts` or dedicated router barrel): Only components requiring the optional `react-router-dom` peer.
   - `@portfolio/ui/virtualized` (`packages/ui/src/components/Virtualized/index.ts`): Only components requiring the optional `@tanstack/react-virtual` peer.
   - Never import optional peer packages into the root `@portfolio/ui` entry point.

## 2. Load the UI component checklist and relevant guides

Load [UI component checklist](./references/ui-component-checklist.md) for the required file layout, styling/token contracts, Storybook story structure, and verification commands. Consult `docs/` selectively:

- Component APIs, props/refs, styling, accessibility, and Storybook: `docs/component-guidelines.md`
- TypeScript, naming, imports, and React 19 peer compatibility: `docs/coding-standards.md`
- Render purity, virtualization, and reduced-motion/asset rules: `docs/performance.md`
- RTL test design and verification matrix: `docs/testing-strategy.md`

## 3. Design the component contract before editing

Before writing files, define:

- **Native semantic element & props:** Underlying HTML element (`button`, `a`, `input`, `div`, `nav`, `section`, etc.), named `ComponentNameProps` type based on `ComponentPropsWithRef<'...'>` (accepting React 19 `ref` as a prop; avoid new `forwardRef` wrappers), forwarded native/ARIA/form props, and discrete `variant`/`size` unions (or discriminated unions for mutually exclusive modes) instead of tangled boolean flags.
- **Controlled vs. uncontrolled ownership:** Explicit ownership contract (`value`/`onChange` or `onValueChange` vs. `defaultValue`) if stateful; consumers own labels, help text, validation errors, and translations unless a specific accessible label prop is required (such as `aria-label` or `closeLabel`).
- **React peer compatibility:** Stay strictly within the `react` peer range (`^19.0.0`) declared in `packages/ui/package.json`. Do not adopt React 19.2+/19.3+-only APIs inside `packages/ui` without explicit approval to raise the peer floor.
- **Styling, tokens, and themes:** Reuse semantic `--ui-*` CSS variables and `ui-*` Tailwind utilities from `packages/ui/src/styles/`. Use static class mappings (never dynamic Tailwind string interpolation) and a colocated `ComponentName.module.css` inside `@layer components` when scoped rules or coordinated states are needed so consumer Tailwind utilities can override defaults cleanly.
- **Accessibility & motion:** Keyboard navigation, visible focus, native `disabled`/`aria-busy`/`aria-invalid` handling, decorative `lucide-react` icons with direct named imports and `aria-hidden="true"`, portaled `data-ui-theme` inheritance (when portaling), and `prefers-reduced-motion` parity.

## 4. Scaffold and implement the component

Create `packages/ui/src/components/<ComponentName>/`:

1. `<ComponentName>.tsx`: Focused function component using relative imports for sibling files inside `packages/ui`.
2. `<ComponentName>.types.ts` (when types benefit from a dedicated module) and `<ComponentName>.module.css` (only when scoped CSS Module rules in `@layer components` are justified).
3. `index.ts`: Explicit named exports for the component and its public prop/variant types.
4. Wire the public export in `packages/ui/src/index.ts` (or the appropriate optional-peer subpath index and `packages/ui/package.json` `exports` map if introducing a new subpath—get explicit approval before adding any new package dependency or peer).
5. Update `packages/ui/README.md`:
   - Add the new export(s) to the Entry points table and import snippet.
   - Document the component's contract, props/variants, accessibility responsibilities, and usage example.

## 5. Author colocated tests and Storybook stories

1. **`<ComponentName>.test.tsx`:**
   - Import Vitest APIs explicitly (`afterEach`, `describe`, `expect`, `it`, `vi`) and call `afterEach(cleanup)`.
   - Import the component through its public entry point or local module consistently with nearby shared UI tests.
   - Query by accessible role/label/name and test default rendering, ref forwarding, native prop forwarding, variants, interactive/keyboard behavior, disabled/loading/invalid states, and cleanup/unmount edge cases.
2. **`<ComponentName>.stories.tsx`:**
   - Use typed `Meta<typeof ComponentName>` and `StoryObj<typeof meta>` from `@storybook/react-vite` with `tags: ['autodocs']`.
   - Include meaningful states (default, variants/sizes, disabled, loading, empty, invalid/error, long text/wrapping) and small stateful wrappers or `play` functions (`storybook/test`) where interaction helps verification.
   - Verify both light and dark themes work cleanly with Storybook's Theme toolbar (including portals if applicable).

## 6. Validate across `@portfolio/ui`, Storybook, and consumers

Remember that `packages/ui/tsconfig.json` excludes `src/**/*.stories.tsx`, so Storybook type-checking (`@portfolio/storybook`) is required to type-check stories!

1. Inspect the diff to confirm only intended `packages/ui` files (and any explicitly requested app consumers) changed, with zero app-specific leaks or optional-peer contamination.
2. Format changed files only:
   `npx --no-install prettier --write <changed-files>`
3. Run the full repository CI checks because shared UI public exports affect all workspaces:
   - `npm run lint`
   - `npm run format:check`
   - `npm run test`
   - `npm run typecheck` (checks `@portfolio/ui`, `@portfolio/storybook`, and every app)
   - `npm run build` (builds Storybook and every consuming app)
     Use `npm.cmd` and `npx.cmd` on Windows PowerShell if `.ps1` launchers are blocked.
4. **Approval gates**: Do not add new runtime/peer dependencies, change `packages/ui` peer version floors, modify Storybook config/addons, or commit/push without explicit user approval.

## 7. Deliver concise handoff

Report in this order:

1. Component purpose, chosen entry point (`@portfolio/ui`, `/router`, or `/virtualized`), and public prop/accessibility contract.
2. Files created and modified with a brief role for each.
3. Theme parity, token/CSS-layer strategy, reduced-motion, and peer-isolation checks applied.
4. Exact commands executed and observed results (plus any unrun live Storybook visual or screen-reader checks).
5. Recommended follow-up (for example, `verify-release` or live Storybook Theme toolbar review, or adopting the component in an app via `enhance-feature`).

## Skill boundaries

- Use **this skill** (`create-ui-component`) to create, test, story, export, and document a net-new shared UI primitive in `packages/ui` and Storybook.
- Use `enhance-feature` to refine, harden, or extend an existing shared UI component or app feature.
- Use `create-feature` to build app-specific features (including optional promotion of an existing feature component to `packages/ui`).
- Use `audit-accessibility` for focused WCAG 2.2, keyboard/focus, ARIA, and contrast audits or remediation across components or apps.
- Use `audit-performance` for evidence-based rendering, virtualization, or bundle optimization.
- Use `refactor-architecture` for structural ownership or dependency-boundary migrations.
- Use `sync-docs` when `docs/component-guidelines.md` or monorepo-wide documentation needs synchronization.
