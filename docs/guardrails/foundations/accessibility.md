# React Accessibility Guardrails

## Scope and ownership

Accessibility owns preventive browser and React defaults targeting **WCAG 2.2 Level AA** when no stricter project target is stated: document landmarks and heading hierarchy, semantic native controls and accessible names, keyboard operability and unobscured focus, modal/dialog focus lifecycles, persistently mounted live-region announcements, contrast/color-independence/target-size thresholds, and ARIA restraint.

Library-specific enforcement remains in sibling guardrails: [React Hook Form](../react-libraries/react-hook-form.md) owns `useId()` form-field wiring, `aria-invalid`, `aria-describedby`, and form-level `role="alert"` errors; [Tailwind CSS](../framework-agnostic/tailwind-css.md) owns `focus-visible:` outlines, `motion-reduce:`, and mobile reflow utilities; [Lucide React](../react-libraries/lucide-react.md) owns tree-shakable UI iconography and icon props; [React](../react-libraries/react.md) owns component composition and pure rendering; [UI Craft](ui-craft.md) owns interactive and async UI state anatomy; [Routing & URL State](routing-and-url-state.md) owns navigation landmarks and `aria-current="page"`; [Error Handling](error-handling.md) owns fallback error alerts; [Performance](performance.md) owns `inert` off-screen drawers and reduced-motion compositor animations; and [Testing](testing.md) owns keyboard and `@axe-core/playwright` verification. For full accessibility audits, screen-reader checks, or custom ARIA Authoring Practices (APG) widgets, follow [React Web Accessibility](../../../.agents/skills/react-web-accessibility/SKILL.md).

## Guardrails

### Do

- **Use semantic HTML, landmarks, and ordered headings:** use `<button type="button">` for actions (`type="submit"` inside forms), `<a href>` for navigation, `<header>`/`<nav>`/`<main>`/`<footer>` landmarks, one logical `<h1>`–`<h6>` hierarchy without skipping heading levels for visual sizing, and `<table>` with `<thead>`/`<th scope>` for tabular data.
- **Give every interactive control and informative image an accurate accessible name:** pair visible `<label htmlFor>` elements with form inputs (see [React Hook Form](../react-libraries/react-hook-form.md)), provide `aria-label` on icon-only buttons with decorative SVGs marked `aria-hidden="true"`, include visible button/link text inside any `aria-label` (WCAG 2.5.3 Label in Name), and write meaningful `alt` text (`alt=""` for decorative images).
- **Preserve keyboard operability, forced-colors visibility, and unobscured focus:** keep DOM order aligned with visual Tab order, apply high-contrast `focus-visible:` outlines (preserve Windows High Contrast / `forced-colors` mode via CSS `outline` or `outline-transparent`; see [Tailwind CSS](../framework-agnostic/tailwind-css.md)), offset sticky headers with `scroll-mt-*` (`scroll-margin-top`) so focused elements remain unobscured, and follow ARIA Authoring Practices (APG) keyboard contracts or vetted headless primitives for composite widgets (menus, tabs, comboboxes).
- **Manage modal and overlay focus lifecycles completely:** prefer native `<dialog>` (`.showModal()`) or a vetted dialog primitive; move initial focus to a meaningful element inside, wrap Tab/Shift+Tab, support `Escape` and a visible close control, keep background content `inert`, and restore focus to the triggering element (or a logical fallback if removed) on close.
- **Announce dynamic status updates without stealing focus:** keep `role="status"` / `aria-live="polite"` containers mounted persistently and update their text content when state changes (screen readers often miss newly inserted polite live regions; reserve `role="alert"` for urgent or form-level failures).
- **Meet WCAG 2.2 AA visual and pointer thresholds:** maintain text contrast `>= 4.5:1` (`>= 3:1` for large text, UI components, and focus indicators), never convey critical errors or state by color or an unlabeled icon alone (pair with visible or `sr-only` text), keep pointer targets `>= 24x24` CSS px (preferring `44x44` for primary touch controls), and honor `prefers-reduced-motion` ([Tailwind CSS](../framework-agnostic/tailwind-css.md), [Performance](performance.md)).
- **Use ARIA sparingly and keep states synchronized:** add ARIA attributes only when native HTML cannot express the semantics, and keep `aria-expanded`, `aria-controls`, `aria-current="page"`, and `aria-pressed` synchronized with rendered UI state.

### Don't

- **Never attach `onClick` to `<div>` or `<span>`** as a clickable control instead of `<button>` or `<a href>`, and never omit `type="button"` on non-submit buttons inside forms.
- **Never use `placeholder` as a field label** or ship icon-only buttons without an accessible name.
- **Never use positive `tabIndex` (`tabIndex={1}`)** to reorder focus, or remove focus outlines without a visible `focus-visible:` replacement.
- **Never trap keyboard users in overlays, leave background controls tabbable behind a modal, or drop focus to `document.body`** when a dialog closes or a focused list item is deleted (move focus deterministically to the next sibling -> previous sibling -> section heading or empty-state CTA).
- **Never conditionally mount a `role="status"` / `aria-live="polite"` node only when a message appears** or steal focus on passive background updates.
- **Never place `aria-hidden="true"` on a focusable element** or any ancestor containing focusable controls.
- **Never add partial ARIA widget roles** (`role="tablist"`, `role="menu"`, `role="dialog"`) without implementing the full APG keyboard contract.

## Minimal patterns

### Icon-only button with `aria-label` and `aria-hidden="true"` SVG

```tsx
export function IconActionButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex size-10 scroll-mt-16 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
    >
      <svg aria-hidden="true" focusable="false" viewBox="0 0 20 20" className="size-5 fill-current">
        <path d="M4 10h12v1.5H4V10z" />
      </svg>
    </button>
  );
}
```

### Native `<dialog>` modal with `.showModal()`, `Escape`, and focus restoration

```tsx
import { useEffect, useId, useRef, type ReactNode } from 'react';

export function ConfirmDialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!dialog.open) dialog.showModal();
      return;
    }

    if (dialog.open) dialog.close();
    if (openerRef.current?.isConnected) {
      openerRef.current.focus();
    }
    openerRef.current = null;
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        // Keep React `open` state synced when closed via `<form method="dialog">` or native `.close()`.
        if (open) onClose();
      }}
      className="m-auto w-full max-w-md rounded-lg bg-white p-6 shadow-xl backdrop:bg-slate-950/50"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-lg font-semibold text-slate-900">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close dialog"
          onClick={onClose}
          className="inline-flex size-10 items-center justify-center rounded-md text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <span aria-hidden="true">&times;</span>
        </button>
      </div>
      {children}
    </dialog>
  );
}
```

### Persistently mounted polite live region (`role="status"`)

```tsx
export function SaveStatusRegion({ statusMessage }: { statusMessage: string }) {
  // Keep the live region mounted before statusMessage updates so screen readers announce transitions.
  return (
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {statusMessage}
    </p>
  );
}
```

## Verification and references

- Complete affected user flows with keyboard only (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`), verifying logical Tab order, visible unobscured focus, and focus restoration after closing dialogs or deleting items.
- Run Playwright + `@axe-core/playwright` scans after reaching each relevant interactive state (and optionally enable `eslint-plugin-jsx-a11y` for static JSX checks).
- Skill and sibling references: [React Web Accessibility](../../../.agents/skills/react-web-accessibility/SKILL.md), [UI Craft](ui-craft.md), [Testing](testing.md), [Routing & URL State](routing-and-url-state.md), [Error Handling](error-handling.md), [React](../react-libraries/react.md), [Tailwind CSS](../framework-agnostic/tailwind-css.md), [Lucide React](../react-libraries/lucide-react.md), [React Hook Form](../react-libraries/react-hook-form.md), [Performance](performance.md).
- Maintainer and standards docs: [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [ARIA Authoring Practices Guide (APG)](https://www.w3.org/WAI/ARIA/apg/), [MDN `<dialog>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog), [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing).
