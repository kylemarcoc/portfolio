# Component Enhancement Checklist & Validation

Use this reference when enhancing an existing React component in `packages/ui` or any app workspace under `apps/*`.

## 1. Stack & workspace conventions

Inspect the owning workspace's `package.json`, framework config, and nearby files before editing:

| Workspace type                | Naming & directives                                                                                                                 | Styling & theme                                                                                 | Localization & tests                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Shared UI (`packages/ui`)     | `ComponentName/ComponentName.tsx`, `*.types.ts`, `*.test.tsx`, `*.stories.tsx`, `index.ts`                                          | Tailwind v4 `--ui-*`/`ui-*` tokens, optional CSS Module in `@layer components`, `data-ui-theme` | No app copy or i18n; Vitest + RTL (`jsdom`); Storybook (`@storybook/react-vite`)                               |
| Vite + React app (`apps/*`)   | `PascalCase.tsx`, `useSomething.ts`, `ComponentName.test.tsx`                                                                       | Tailwind v4 + `--ui-*`/`ui-*` tokens; preserve app theme provider (`data-ui-theme` / `dark`)    | Keep all configured locale files in sync when `i18next` is present; Vitest + RTL (`jsdom`)                     |
| Next.js App Router (`apps/*`) | Preserve existing casing (`kebab-case.tsx` or `PascalCase.tsx`) with `PascalCase` exports; `'use client'` on interactive components | Tailwind v4 + `--ui-*`/`ui-*` tokens; preserve root `data-ui-theme`                             | Keep English-only unless localized; add `// @vitest-environment jsdom` to DOM tests in Node-default workspaces |

## 2. Props, refs, and state hygiene audit

- **Native element forwarding**: Extend `ComponentPropsWithRef<'button' | 'input' | ...>` when exposing a DOM ref, or `ComponentPropsWithoutRef<'...'>` when no ref is supported. Forward ARIA, form, and event attributes cleanly.
- **React 19 `ref` prop**: Accept `ref` directly in props rather than adding new `forwardRef` wrappers unless external compatibility requires it. Preserve the DOM element type an existing `ref` points to.
- **Variant & mode clarity**: Replace tangled boolean flag combinations with discrete `variant`/`size` unions or discriminated unions for mutually exclusive modes.
- **Controlled vs. uncontrolled**: Keep ownership explicit and stable for the field's lifetime (`value` + `onChange`/`onValueChange` vs. `defaultValue`/`defaultChecked`).
- **Render purity & effects**:
  - Derive display state inline during render instead of copying props/state in `useEffect`.
  - Clean up subscriptions, listeners, observers, and timers in effect teardown.
  - Keep `memo`, `useMemo`, and `useCallback` tied to measured or clearly expensive work, with complete dependency arrays.

## 3. Accessibility, keyboard, motion & theme gate

- **Semantics**: Native `<button type="button">` for actions (`type="submit"` only when explicitly submitting), `<a href>` or router links for navigation, `<label>` associated with every form control. Never use clickable `<div>`/`<span>` as controls.
- **Accessible names & icons**: Supply `aria-label` (or visible text) on icon-only controls; mark decorative icons `aria-hidden="true"`.
- **Forms & async feedback**: Connect error/help text with `aria-describedby`, set `aria-invalid` on invalid fields, preserve the action's accessible name during `loading` (`aria-busy="true"` + disabled activation), and announce async status with `role="status"` (`aria-live="polite"`) or urgent errors with `role="alert"`.
- **Dialogs & popovers**: Ensure an accessible heading (`aria-labelledby`), intentional initial focus, Tab/Shift+Tab containment, Escape dismissal, a visible close button, and focus restoration to the trigger (or logical successor). Keep portaled overlays compatible with `data-ui-theme`.
- **Responsiveness & motion**: Check narrow and wide viewports, allow labels to wrap, verify light and dark contrast (where supported), and respect `prefers-reduced-motion`.

## 4. Shared UI (`packages/ui`) & Storybook checklist

When the target component lives in `packages/ui/src/components/<ComponentName>/`:

- **Entry points (`packages/ui/package.json`)**:
  - Core primitives export from `packages/ui/src/index.ts` (`@portfolio/ui`).
  - Optional peer integrations stay isolated in `@portfolio/ui/router` (`react-router-dom`) and `@portfolio/ui/virtualized` (`@tanstack/react-virtual`).
- **No app coupling**: Keep app copy, translations, router assumptions, API clients, and business rules out of `packages/ui`.
- **Storybook (`*.stories.tsx`)**:
  - Use typed `Meta<typeof Component>` / `StoryObj<typeof meta>` from `@storybook/react-vite` with `tags: ['autodocs']`.
  - Cover meaningful states (default, disabled, loading, invalid/error, empty, long labels) and use a small wrapper or `play` function (`storybook/test`) when interaction verification adds value.
- **Docs**: Update `packages/ui/README.md` if public props, exports, accessibility behavior, or usage examples changed.

## 5. Oxlint boundaries (`.oxlintrc.json`)

Every modified component file must pass:

- `react/rules-of-hooks` (error) and `react/only-export-components` (warn; keep non-component helpers/types clean).
- `jsx-a11y/alt-text` (warn), `typescript/no-explicit-any` (warn), and `typescript/no-non-null-assertion` (warn).
- `import/no-cycle` (error): import sibling modules directly (`./...`); never import the owning folder's `index.ts` barrel from inside it.
- `no-restricted-imports` (error): no deep `@/features/<name>/<submodule>` imports from outside a feature; no `app/` or `routes/` imports inside `features/`, `lib/`, `server/`, or `shared/`; no `features/` imports inside `shared/`.

## 6. Verification command matrix

Run from the repository root. Use `npm.cmd` and `npx.cmd` on Windows PowerShell if `.ps1` launchers are blocked.

### Format changed files only

```sh
npx --no-install prettier --write <changed-files>
npx --no-install prettier --check <changed-files>
```

### Single-app component change

Discover `<workspace-name>` from `apps/<app>/package.json` (for example, `@portfolio/<app-name>`):

```sh
npm run lint
npm run test --workspace=<workspace-name> -- <workspace-relative-test-path>
npm run test --workspace=<workspace-name>
npm run typecheck --workspace=<workspace-name>
npm run build --workspace=<workspace-name>
```

### Shared UI (`packages/ui`) or multi-app change

Run the full CI suite:

```sh
npm run lint
npm run format:check
npm run test
npm run typecheck
npm run build
```

When Storybook routing or base-path behavior is affected, also verify the Pages Storybook build using the `STORYBOOK_BASE_PATH` configured in `.github/workflows/deploy.yml` (then clear the env var) and review affected stories in both themes when feasible.
