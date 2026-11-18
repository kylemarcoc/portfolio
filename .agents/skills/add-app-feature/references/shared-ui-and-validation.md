# Shared UI Promotion, Boundaries & Validation

Use this reference when deciding whether UI belongs in `packages/ui` (`@portfolio/ui`), enforcing `.oxlintrc.json` module rules, and selecting verification checks.

## 1. Promoting reusable UI to `@portfolio/ui`

Keep feature-specific terminology, state hooks, i18next copy, Redux, TanStack Query, and app routing inside the owning app. Promote a component to `packages/ui/src/components/<ComponentName>/` only when it is domain-independent and has concrete cross-app reuse.

Required files per shared component:

```text
packages/ui/src/components/<ComponentName>/
├── <ComponentName>.tsx
├── <ComponentName>.test.tsx
├── <ComponentName>.stories.tsx
└── index.ts
```

Optional files when justified: `<ComponentName>.types.ts` and `<ComponentName>.module.css` (inside `@layer components` when consumer Tailwind utilities should override defaults).

Rules for `@portfolio/ui`:

- **Entry points (`packages/ui/package.json`)**:
  - Core primitives: export from `packages/ui/src/index.ts` (`@portfolio/ui`).
  - Optional peer integrations: keep `react-router-dom` exports in `@portfolio/ui/router` (`src/components/LinkButton/index.ts`) and `@tanstack/react-virtual` exports in `@portfolio/ui/virtualized` (`src/components/Virtualized/index.ts`) so apps without those peers do not pull them in.
- **React 19 & peer contract**: Accept `ref` as a prop (`ComponentPropsWithRef<'...'>` when forwarding DOM refs) and stay compatible with the `react` peer range in `packages/ui/package.json`. Use relative imports inside `packages/ui`.
- **Styling & themes**: Use `--ui-*` semantic CSS variables and `ui-*` tokens from `packages/ui/src/styles/`; preserve light/dark `data-ui-theme` rendering and `prefers-reduced-motion` behavior.
- **Storybook (`apps/storybook/.storybook/main.ts`)**:
  - Stories under `packages/ui/src/components/**/*.stories.tsx` are discovered automatically.
  - Use typed `Meta<typeof Component>` / `StoryObj<typeof meta>` from `@storybook/react-vite` with `tags: ['autodocs']`, args/controls, and meaningful states (default, disabled, loading, invalid/error, empty). Add a `play` function (`storybook/test`) when interaction verification adds value.

## 2. Oxlint & architectural boundaries (`.oxlintrc.json`)

Every new or modified file must satisfy these rules:

- **Feature barrel discipline (`no-restricted-imports`)**: Outside a feature, import only from `@/features/<name>` (resolving `index.ts`). Never deep-import `@/features/<name>/<submodule>`.
- **Relative sibling imports inside features**: Inside `src/features/<name>/`, import sibling files directly (`./...`, `../...`) and never import your own `index.ts` barrel (`import/no-cycle`).
- **One-way dependency layering (`no-restricted-imports`)**:
  - Files in `apps/*/src/{features,lib,server}/**/*` must **not** import from `app/` or `routes/`.
  - Files in `apps/*/src/shared/**/*` must **not** import from `app/`, `features/`, or `routes/`.
- **Hooks & type safety**: Respect `react/rules-of-hooks`, `react/only-export-components`, `jsx-a11y/alt-text`, and avoid `any` (`typescript/no-explicit-any`) and unguarded non-null assertions (`typescript/no-non-null-assertion`).

## 3. Accessibility & UI quality gate

- Native interactive elements (`<button type="button">`, `<a href>`, `<input>`, `<label>`); never mimic buttons/links with clickable `<div>`/`<span>`.
- Visible labels on every form control, accessible names on icon-only buttons, `aria-hidden="true"` on decorative icons.
- Validation errors linked with `aria-describedby` and `aria-invalid`; async loading/results announced via `role="status"` (`aria-live="polite"`) or `role="alert"` for errors.
- Dialogs provide title, initial focus, Tab/Shift+Tab containment, Escape dismissal, visible close button, and focus restoration to the trigger.
- Check narrow and wide viewports plus both light and dark themes (where supported).

## 4. Verification command matrix

Run from the repository root. On Windows PowerShell, use `npm.cmd` and `npx.cmd` if `.ps1` script execution is blocked.

### Format changed files first

```sh
npx --no-install prettier --write <changed-files>
npx --no-install prettier --check <changed-files>
```

### Single-app feature change

| Workspace               | Targeted checks                                                                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@portfolio/site`       | `npm run lint` · `npm run test:portfolio` · `npm run typecheck --workspace=@portfolio/site` · `npm run build:portfolio`                             |
| `@portfolio/storefront` | `npm run lint` · `npm run test:storefront` · `npm run typecheck --workspace=@portfolio/storefront` · `npm run build:storefront`                     |
| `@portfolio/sanitiser`  | `npm run lint` · `npm run test --workspace=@portfolio/sanitiser` · `npm run typecheck --workspace=@portfolio/sanitiser` · `npm run build:sanitiser` |

To run a single test file during iteration:

```sh
npm run test --workspace=<workspace-name> -- <workspace-relative-test-path>
```

### Shared UI (`packages/ui`), public exports, or multi-app change

Run the full CI suite:

```sh
npm run lint
npm run format:check
npm run test
npm run typecheck
npm run build
```

When Storybook base behavior or GitHub Pages staging is affected, also verify the Pages Storybook build (`STORYBOOK_BASE_PATH=/portfolio/storybook/` + `npm run build:storybook`, then clear the env var) and inspect the rendered app/stories in a browser when feasible.
