# Lucide React Guardrails

## Scope and ownership

Lucide React owns **UI iconography** in React apps (action icons, navigation glyphs, status indicators) when the target repository has not standardized on another icon library. It must **not** own interactive button or link semantics ([Accessibility](../foundations/accessibility.md)), layout, sizing, or color tokens ([Tailwind CSS](../framework-agnostic/tailwind-css.md)), or third-party brand logos and complex illustrations.

## Guardrails

### Do

- **Use static named imports** (`import { Search, X } from 'lucide-react'`) so ESM bundlers tree-shake unused icons out of production bundles (or direct subpath imports if a specific bundler configuration requires it).
- **Prefer a finite typed `Record<Key, LucideIcon>` lookup map for data-driven icons** (type-safe, tree-shakable, zero hydration flash); reserve `DynamicIcon` from `lucide-react/dynamic` (`lucide-react >= 0.471.0`) strictly for genuinely unbounded runtime icon names (such as CMS or database-driven catalogs) while accounting for bundle and SSR loading tradeoffs.
- **Type icon props and wrappers with `LucideIcon` and `LucideProps`** from `lucide-react` rather than loose component types (`React.ComponentType<any>`).
- **Keep icon styling consistent with `currentColor`, Tailwind `size-* shrink-0`, and shared defaults:** inherit color from surrounding text (`currentColor`), size consistently via Tailwind `size-*` + `shrink-0` in flex layouts (or a consistent `size` prop without mixing conflicting `size` and `w-*`/`h-*` utilities), and use `LucideProvider` (available in `lucide-react` v1+) when setting app- or subtree-wide defaults (`strokeWidth`, `size`, `color`) rather than repeating props at every call site.
- **Pair icons with semantic controls and accessible labels:** enforce semantic wrappers, accessible names, and color/icon status pairing per [Accessibility](../foundations/accessibility.md#do), and keep decorative icons hidden from assistive tech (`aria-hidden="true"` is the v1+ default when no label prop is passed; keep it explicit when supporting older versions or custom SVGs).
- **Avoid deprecated or removed Lucide APIs across versions:** inspect installed `.d.ts` definitions and `@typescript-eslint/no-deprecated` before importing aliases, and match stroke scaling to your installed major (`nonScalingStroke` on `v1.0+` vs. `absoluteStrokeWidth` on pinned `v0.x` releases where `nonScalingStroke` does not yet exist).

### Don't

- **Never use namespace or full-catalog imports** (`import * as Icons from 'lucide-react'` or `import { icons } from 'lucide-react'`)—they defeat tree-shaking and bundle thousands of unused icons.
- **Never attach `onClick` directly to a Lucide icon** (`<Trash2 onClick={...} />`) instead of wrapping it in a native `<button>` or `<a href>`.
- **Never mix mismatched icon sets or inconsistent stroke weights** on the same screen.
- **Never import trademarked third-party brand logos from `lucide-react`** (removed in Lucide v1.0—use dedicated brand SVGs such as Simple Icons instead) or use Lucide for complex multi-color illustrations.

## Minimal patterns

### Accessible icon-only and labeled buttons

```tsx
import { Plus, X } from 'lucide-react';

export function ToolbarActions({
  onCreate,
  onClose,
}: {
  onCreate: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onCreate}
        className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      >
        <Plus className="size-4 shrink-0" aria-hidden="true" />
        <span>New item</span>
      </button>
      <button
        type="button"
        aria-label="Close panel"
        onClick={onClose}
        className="inline-flex size-10 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      >
        <X className="size-4 shrink-0" aria-hidden="true" />
      </button>
    </div>
  );
}
```

### Typed `LucideIcon` prop and tree-shakable lookup map

```tsx
import { AlertTriangle, CheckCircle2, Info, type LucideIcon } from 'lucide-react';

type StatusTone = 'success' | 'warning' | 'info';

const STATUS_ICONS: Record<StatusTone, LucideIcon> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  info: Info,
};

export function StatusBadge({ tone, label }: { tone: StatusTone; label: string }) {
  const Icon = STATUS_ICONS[tone];

  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-800">
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
```

## Verification and references

- Inspect production build output (`vite build` or equivalent) to confirm only imported icons are bundled rather than the full `lucide-react` catalog.
- Verify icon-only controls pass keyboard navigation and `@axe-core/playwright` accessible-name checks ([Accessibility](../foundations/accessibility.md)).
- Skill and sibling references: [Accessibility](../foundations/accessibility.md), [Tailwind CSS](../framework-agnostic/tailwind-css.md), [Performance](../foundations/performance.md), [React, Hooks, and Tailwind CSS](../../../.agents/skills/react-web-engineering/references/react-and-tailwind.md), [Dependency versions](../../../.agents/skills/react-web-engineering/references/dependency-versions.md).
- Maintainer docs: [Lucide React guide](https://lucide.dev/guide/packages/lucide-react), [Lucide DynamicIcon](https://lucide.dev/guide/packages/lucide-react#dynamic-icon), [Lucide releases](https://github.com/lucide-icons/lucide/releases).
