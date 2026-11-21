# Shared UI Component Checklist & Validation

Use this reference alongside `packages/ui/README.md` and `docs/component-guidelines.md` when authoring a net-new component in `packages/ui` (`@portfolio/ui`).

## 1. Required folder layout

Place new primitives under `packages/ui/src/components/<ComponentName>/` using PascalCase folder and component filenames:

```text
packages/ui/src/components/<ComponentName>/
├── <ComponentName>.tsx
├── <ComponentName>.types.ts        # Optional: when prop/variant contracts warrant separation
├── <ComponentName>.module.css      # Optional: scoped styles inside @layer components
├── <ComponentName>.test.tsx
├── <ComponentName>.stories.tsx
└── index.ts
```

Use relative imports inside `packages/ui` (never `@/` aliases).

## 2. Entry-point & peer-dependency rules

Inspect `packages/ui/package.json` before wiring exports:

| Entry point                 | Export barrel                                     | Allowed optional peers             |
| --------------------------- | ------------------------------------------------- | ---------------------------------- |
| `@portfolio/ui`             | `packages/ui/src/index.ts`                        | None (React + `lucide-react` only) |
| `@portfolio/ui/router`      | `packages/ui/src/components/LinkButton/index.ts`  | `react-router-dom`                 |
| `@portfolio/ui/virtualized` | `packages/ui/src/components/Virtualized/index.ts` | `@tanstack/react-virtual`          |

- Keep the root `@portfolio/ui` entry point strictly free of optional peer imports.
- Stay within the `react` peer range (`^19.0.0`) declared in `packages/ui/package.json`.
- Keep `"sideEffects": ["**/*.css"]` accurate so consuming bundlers tree-shake unused components cleanly.
- Use direct named imports from `lucide-react` (never `import * as Icons`) and add `aria-hidden="true"` to decorative icons.

## 3. Props, refs, styling, and accessibility checklist

- **React 19 refs:** Accept `ref` as a regular prop via `ComponentPropsWithRef<'...'>` (avoid new `forwardRef` wrappers). Return a cleanup function from ref callbacks when attaching observers/listeners.
- **Native semantics:** Render native `<button>`, `<a>`, `<input>`, `<select>`, `<textarea>`, `<nav>`, `<section>`, `<header>`, `<footer>` elements instead of clickable `<div>`/`<span>` controls. Default buttons to `type="button"`.
- **Clean prop contracts:** Use discrete `variant`/`size` unions or discriminated mode unions instead of competing boolean flags. Forward native attributes (`id`, `className`, `style`, ARIA, form/event props) and document which element receives `className` and `ref`.
- **Tailwind CSS v4 + tokens:**
  - Use semantic `--ui-*` custom properties and `ui-*` utilities (`bg-ui-surface`, `text-ui-text-muted`, `border-ui-border`, `bg-ui-accent`, `text-ui-error`, `rounded-ui-*`, `gap-ui-*`).
  - Map variants to complete static class strings—never construct Tailwind class names via string interpolation.
  - Put CSS Module defaults inside `@layer components` when consumer Tailwind utilities should cleanly override them.
- **Themes & motion:**
  - Verify light and dark appearance under `data-ui-theme="light"` and `data-ui-theme="dark"` (including portaled elements inheriting document-root theme).
  - Honor `prefers-reduced-motion` on all transitions/animations.
- **Accessibility:**
  - Keep focus rings visible and unobscured.
  - Let consumers supply visible labels, `id`, `aria-describedby`, `aria-invalid`, and translated copy; never hardcode English product copy inside shared primitives (except accessible defaults explicitly overridable via props when a pattern requires them).
  - Preserve native `disabled`, `aria-busy`, keyboard activation, Escape dismissal, and focus restoration where applicable.

## 4. Storybook story checklist

Storybook automatically discovers `packages/ui/src/components/**/*.stories.tsx` via `apps/storybook/.storybook/main.ts`.

- Import `type { Meta, StoryObj } from '@storybook/react-vite'`.
- Include `tags: ['autodocs']`, clear `title` matching sibling stories, typed `args`, and useful controls.
- Cover default, variants/sizes, disabled, loading, empty, invalid/error, and long-text/wrapping states where supported.
- Use small stateful story wrappers or awaited `play` functions (`storybook/test`) only when they meaningfully clarify interactive behavior.
- Never import app code or live external services into stories.

## 5. Documentation sync

In the same change, update `packages/ui/README.md`:

- Add the component and exported types to the **Entry points** table and import example.
- Add a concise section describing its element semantics, props/variants, accessibility responsibilities, and a copyable usage snippet.

## 6. Verification commands

Because `packages/ui/tsconfig.json` excludes `src/**/*.stories.tsx`, you must validate both `@portfolio/ui` and `@portfolio/storybook` alongside consuming apps.

Run from the repository root (use `npm.cmd` and `npx.cmd` on Windows PowerShell if `.ps1` launchers are blocked):

```sh
npx --no-install prettier --write <changed-files>
npm run lint
npm run format:check
npm run test --workspace=@portfolio/ui -- src/components/<ComponentName>/<ComponentName>.test.tsx
npm run test
npm run typecheck
npm run build
```

For visual and Theme toolbar verification, run `npm run dev:storybook` (or note it as an unverified manual check if no browser session was run).
