# Tailwind CSS Guardrails

## Scope and ownership

Tailwind CSS (v4+) owns utility-based styling, design token mapping (`@theme`), layout spacing (`gap-*`), cascade layers (`@layer`), stacking contexts (`isolate`, `z-*`), static class detection, numeric alignment (`tabular-nums`), responsive breakpoints, and interaction state utilities (`hover:`, `focus-visible:`, `motion-reduce:`). Cross-cutting visual hierarchy, spacing rhythm, UI state anatomy, action/copy honesty, and anti-AI-slop defaults live in [UI Craft](../foundations/ui-craft.md); semantic HTML belongs to [Accessibility](../foundations/accessibility.md); and runtime state belongs to React or state stores.

## Guardrails

### Do

- **Use Tailwind CSS v4+ CSS-first setup, verify browser targets, and reuse design tokens:** configure entry CSS with `@import "tailwindcss";` and `@theme` tokens, confirm browser compatibility ([Tailwind compatibility](https://tailwindcss.com/docs/compatibility)), and follow existing tokens when extending an app or define `@theme` color/type tokens on greenfield surfaces ([UI Craft](../foundations/ui-craft.md)).
- **Own sibling spacing from the parent with `flex`/`grid` + `gap-*`:** prefer `gap-*` (`gap-x-*`, `gap-y-*`) over `space-x-*`/`space-y-*` (whose child-combinator margins break when flex items wrap, reorder via `order-*`, or render conditionally), keeping reusable component roots free of outer margins per [UI Craft](../foundations/ui-craft.md#do).
- **Keep custom CSS inside `@layer`:** place custom resets and element defaults inside `@layer base` and reusable custom classes inside `@layer components` so unlayered CSS never outranks `@layer utilities` (`p-*`, `m-*`, `gap-*`) ([Adding custom styles](https://tailwindcss.com/docs/adding-custom-styles)).
- **Apply utility safeguards for numeric alignment, flex/grid sizing, dynamic viewport height, and theming:** use `tabular-nums` for aligned numbers; `flex-wrap`, `min-w-0` with `truncate` / `wrap-break-word`, and `overflow-x-auto` for responsive reflow; `min-h-0` on flex/grid parents wrapping `overflow-y-auto` panes; `shrink-0` on fixed-size controls in flex rows; `aspect-*` or explicit `h-*`/`w-*` sizing on media and skeletons ([Performance](../foundations/performance.md)); `min-h-dvh` / `h-dvh` over `100vh`; and one dark-mode strategy (`prefers-color-scheme` vs. `@custom-variant dark`).
- **Keep every generated class name statically detectable.** Map finite variants (`tone`, `size`, `status`) to complete literal class strings in a lookup object.
- **Use CSS custom properties or inline `style` for truly dynamic runtime values** (such as computed widths, percentages, or coordinates) when finite tokens do not fit.
- **Register shared workspace source paths in monorepos:** declare `@source "../packages/ui/src";` relative to the CSS file importing Tailwind so shared workspace packages and outputs otherwise skipped by `.gitignore` are scanned.
- **Extract repeated multi-utility patterns into shared components** rather than copy-pasting long utility chains across features, and use `tailwind-merge` (e.g., a `cn` helper) when reusable primitives accept caller `className` overrides so utility conflicts resolve deterministically.
- **Scope stacking contexts with `isolate` and a small `z-*` scale:** apply `isolate` (`isolation: isolate`) to composite overlays, sticky headers, and cards to contain internal layering, and use a small documented z-index scale (`z-10`–`z-50`) instead of escalating arbitrary overrides.
- **Include visible keyboard focus (`focus-visible:`) and `motion-reduce:` support** on interactive controls and transitions (e.g., `focus-visible:outline-2 focus-visible:outline-offset-2` and `motion-reduce:transition-none`).
- **Guard Preflight when migrating standalone prototypes** that must preserve legacy styles pixel-for-pixel—import Tailwind theme and utilities selectively or scope resets instead of clobbering existing layout rules ([Prototype migration](../../../.agents/skills/react-web-engineering/references/prototype-migration.md#convert-an-html-template)).

### Don't

- **Never concatenate dynamic class names** (`bg-${tone}-500` or `'text-' + size`)—Tailwind's scanner only detects complete class candidates in source text.
- **Never fight Tailwind specificity with scattered `!important` (`!`) overrides** or arbitrary pixel values when a theme token exists.
- **Never hardcode outer margins (`mt-*`, `mb-*`, `mx-*`) on reusable component roots or use `space-x-*` on wrapping flex rows**—let the parent layout container space siblings with `gap-*`.
- **Never write unlayered custom CSS resets or overrides alongside Tailwind v4 utilities, legacy `@tailwind` directives / `tailwind.config.*`, or arbitrary `z-[9999]` overrides**—use `@layer base`/`@layer components` and `isolate`.
- **Never hide focus outlines (`outline-none`) or style interactive buttons/links without a clear `focus-visible:` outline (or `outline-hidden` / `outline-transparent` alongside `ring-*` for `forced-colors`).**

## Minimal patterns

### CSS entry with `@theme` and layered custom base rules

```css
/* src/index.css */
@import 'tailwindcss';

@theme {
  --color-brand: oklch(0.54 0.21 264);
}

@layer base {
  /* Keep element defaults in @layer base so @layer utilities (p-*, m-*, gap-*) still win */
  html {
    color-scheme: light;
  }

  body {
    margin: 0;
  }
}
```

### Complete class lookup map + CSS custom property for dynamic width

```tsx
import type { CSSProperties } from 'react';

export type BannerTone = 'info' | 'warning' | 'danger';

const TONE_CLASSES: Record<BannerTone, string> = {
  info: 'border-sky-200 bg-sky-50 text-sky-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  danger: 'border-red-200 bg-red-50 text-red-900',
};

export function ProgressBanner({
  tone,
  percent,
  message,
  onDismiss,
}: {
  tone: BannerTone;
  percent: number;
  message: string;
  onDismiss?: () => void;
}) {
  const clamped = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;

  return (
    <div className={`rounded-md border p-3 ${TONE_CLASSES[tone]}`} role="status">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{message}</p>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded px-2 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          >
            Dismiss
          </button>
        )}
      </div>
      <div
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/10"
        role="progressbar"
        aria-label={message}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
      >
        <div
          className="h-full bg-current transition-[width] motion-reduce:transition-none"
          style={{ width: `${clamped}%` } satisfies CSSProperties}
        />
      </div>
    </div>
  );
}
```

### Cohesive header with single primary CTA, `tabular-nums`, and responsive wrap

```tsx
export function InvoiceHeader({
  invoiceCount,
  onExportCsv,
  onCreateInvoice,
}: {
  invoiceCount: number;
  onExportCsv: () => void;
  onCreateInvoice: () => void;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Invoices</h1>
        <p className="text-sm text-slate-600 tabular-nums">{invoiceCount} open records</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onExportCsv}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 motion-reduce:transition-none"
        >
          Export CSV
        </button>
        <button
          type="button"
          onClick={onCreateInvoice}
          className="rounded-md bg-linear-to-r from-indigo-600 to-violet-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 motion-reduce:transition-none"
        >
          New invoice
        </button>
      </div>
    </header>
  );
}
```

## Verification and references

- Inspect rendered routes across narrow and wide viewports for overflow, clipping, contrast, and focus rings ([React UI Review](../../../.agents/skills/react-web-ui-review/SKILL.md)).
- Verify production CSS bundles contain expected variant utilities and zero unused overrides.
- Skill and sibling references: [UI Craft](../foundations/ui-craft.md), [Accessibility](../foundations/accessibility.md), [React, Hooks, and Tailwind CSS](../../../.agents/skills/react-web-engineering/references/react-and-tailwind.md), [React UI Review](../../../.agents/skills/react-web-ui-review/SKILL.md), [React UI from Image](../../../.agents/skills/react-web-ui-from-image/SKILL.md).
- Maintainer docs: [Tailwind theme variables](https://tailwindcss.com/docs/theme), [Adding custom styles (`@layer`)](https://tailwindcss.com/docs/adding-custom-styles), [Tailwind `gap`](https://tailwindcss.com/docs/gap), [Class detection](https://tailwindcss.com/docs/detecting-classes-in-source-files), [Responsive design](https://tailwindcss.com/docs/responsive-design), [Tailwind compatibility](https://tailwindcss.com/docs/compatibility).
