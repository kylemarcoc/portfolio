# UI CSS layer ordering and base imports

## Import global Tailwind stylesheets before UI components and keep base.css unlayered

- **Date:** 2026-11-30 (commits `7243a65`, `cf798a7`, `154e2c3`)
- **Scope:** All consuming apps (`apps/portfolio`, `apps/tic-tac-toe`, `apps/storybook`, and any new workspace importing `@portfolio/ui`)
- **Evidence:** Commit `7243a65` migrated `@portfolio/ui` primitives to CSS Modules declared inside `@layer components`. Commits `cf798a7` and `154e2c3` fixed cascade regressions where importing UI components before `globals.css`/`preview.css` declared `@layer components` ahead of Tailwind's `@layer theme, base, components, utilities` order, and wrapping `@import '@portfolio/ui/base.css'` in `layer(base)` created a redundant nested `base.base` layer (`packages/ui/src/styles/base/base.css` already wraps its rules in `@layer base`).
- **Action:** In every app or Storybook entry point (`src/main.tsx`, `.storybook/preview.tsx`), import the global Tailwind stylesheet (`./app/styles/globals.css` or `./preview.css`) before any component imports that pull in `@portfolio/ui` CSS Modules, and import `@portfolio/ui/base.css` directly without a `layer(base)` wrapper.
- **Reassess when:** `@portfolio/ui` stops using `@layer components` CSS Modules or removes the internal `@layer base` wrapper from `packages/ui/src/styles/base/base.css`.
