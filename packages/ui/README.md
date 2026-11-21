# Shared UI

This private, source-first workspace contains reusable React components, theme tokens, tests, and colocated Storybook stories. Consuming apps and Storybook compile its TypeScript and CSS directly (the Next.js sanitiser via `transpilePackages`); no UI build or watcher is required.

## Entry points

| Import                      | Exports                                                                                                                                                                                                        | Optional peer    |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `@portfolio/ui`             | `Button`, `Card`, `Container`, `Dropdown`, `DropdownOption`, `FileUpload`, `Footer`, `Header`, `Link`, `RevealSection`, `Stepper`, `Text`, `TextArea`, `TextInput`, `PopupDialog`, `ToastProvider`, `useToast` | None             |
| `@portfolio/ui/router`      | `LinkButton`                                                                                                                                                                                                   | React Router     |
| `@portfolio/ui/virtualized` | `VirtualizedDropdown`, `VirtualizedList`, `VirtualizedGrid`, `VirtualizedTable`, their hooks and types                                                                                                         | TanStack Virtual |

```tsx
import {
  Button,
  Card,
  Container,
  Dropdown,
  DropdownOption,
  FileUpload,
  Footer,
  Header,
  Link,
  PopupDialog,
  RevealSection,
  Stepper,
  Text,
  TextArea,
  TextInput,
  ToastProvider,
  useToast,
} from '@portfolio/ui';
import { LinkButton } from '@portfolio/ui/router';
import { VirtualizedList } from '@portfolio/ui/virtualized';
```

React and React DOM are peers; see `package.json` for the supported ranges. React Router is needed only for the router entry point, and TanStack Virtual only for the virtualized entry point. The root entry point imports neither. `Button` and `LinkButton` share primary and secondary styles and accept native element props, including refs; `LinkButton` also accepts router props. `TextInput` and `TextArea` accept native field props, including refs, and use shared theme tokens for their field, focus, disabled, and invalid states.

Consume only the entry points declared in `package.json`; paths under `src/` are
implementation details even though workspace bundlers compile the package source.
When adding or removing a public export, update the owning index, this table,
affected stories and tests, and every consuming app in the same change.

UI icons use `lucide-react` with named imports. Decorative icons are hidden from
assistive technology; icon-only controls need an accessible name on the control.
Toast icons are decorative so live regions announce only the message. `useToast`
methods (`success`, `error`, `info`) return a numeric toast ID that can be passed
to `dismiss(id)`; error toasts announce via `role="alert"` while success and info
toasts use `role="status"` (`aria-live="polite"`). Each toast includes a dismiss
button, pauses auto-dismiss on hover or focus, and portals into `document.body`.

### Buttons

`Button` renders a native `<button>` and defaults to `type="button"`. Use
`type="submit"` explicitly for form submission. It accepts native button props,
including `ref`, form attributes, event handlers, and ARIA attributes, with
`variant="primary"` (default) or `"secondary"`, and `size="default"` or `"icon"`.
Icon buttons require an accessible name, such as `aria-label`; hide decorative
icons from assistive technology.

Set `loading` while an action is pending. The button becomes natively disabled,
sets `aria-busy="true"`, and overlays a decorative spinner while keeping its
content mounted, its accessible name intact, and its dimensions unchanged.
Reduced motion stops the spinner animation. When loading ends, the button uses
the caller's `disabled` and `aria-busy` values again. Consumers own asynchronous
work, errors, translated labels, and any live-region announcements.

```tsx
<Button type="submit" loading={isSaving} disabled={!isValid}>
  Save changes
</Button>
```

Storybook includes loading, icon, disabled, and wrapped-label examples. Use the
Theme toolbar to review both themes. `LinkButton` shares the visual variants
and remains a React Router link for navigation.

Both buttons import [Button.module.css](src/components/Button/Button.module.css),
which defines scoped CSS classes using shared theme tokens in the `components`
cascade layer. Consumer Tailwind utilities can override these defaults. Button
types live in [Button.types.ts](src/components/Button/Button.types.ts).

### Content containers

`Container` renders a centered, full-width `<div>` with a maximum width. It exports
`ContainerProps` and `ContainerSize` and accepts native div props, including
`className`, `style`, and `ref`. The `size` prop selects `sm` (48rem), `md` (64rem),
`lg` (80rem, the default), or `full` (no maximum width). Horizontal padding uses
the shared spacing tokens: 1rem by default, 1.5rem at the `sm` breakpoint, and 2rem
at `lg`. Full-width containers retain this padding. Containers also have 1.5rem
vertical padding and 1.5rem top and bottom margins. Consumers own semantic
landmarks and can customize spacing through native `style` props.

```tsx
<main>
  <Container size="md">
    <h1>Account settings</h1>
    <Text as="p">Manage your profile and preferences.</Text>
  </Container>
</main>
```

### Headers and footers

`Header` and `Footer` render native `<header>` and `<footer>` elements with themed
surfaces, text, and a bottom or top border respectively. They export `HeaderProps`
and `FooterProps` and accept native element props, including `children`, `className`,
`style`, and `ref`. They add no navigation, text, positioning, or interactions.
Headers have 1rem vertical padding and a 1.5rem bottom margin. Footers have 1.5rem
vertical padding and a 2rem top margin. Consumers own content, translations, and
responsive layout; compose with `Container` for responsive horizontal gutters.
Reset a nested container's vertical spacing to avoid adding it to the landmark's
padding, as shown below.

```tsx
<Header>
  <Container
    className="flex flex-wrap items-center justify-between gap-ui-4"
    style={{ marginBlock: 0, paddingBlock: 0 }}
  >
    <Link href="#top">Portfolio</Link>
    <nav aria-label="Primary navigation">
      <Link href="#contact">Contact</Link>
    </nav>
  </Container>
</Header>
<main>{/* Page content */}</main>
<Footer>
  <Container style={{ marginBlock: 0, paddingBlock: 0 }}>
    <Text as="p" className="mb-0">Built with care.</Text>
  </Container>
</Footer>
```

Place page-level headers and footers outside `main` and sectioning elements so
they expose the banner and content-info landmarks. Label multiple navigation
regions distinctly. Storybook includes navigation, actions, footer columns, and
a complete page layout; use its Theme toolbar to review both themes.

### Cards

`Card` renders a themed `<div>` for related content and exports `CardProps` and
`CardVariant`. It accepts native div props, including `className`, `style`, and
`ref`. Both variants use the shared surface, text, accent/muted border and ring
tokens (`border-ui-accent/40 ring-1 ring-ui-accent/15` in light mode,
`dark:border-ui-text-muted/35 dark:ring-ui-text-muted/15` in dark mode), radius,
and spacing tokens, with 1rem padding below `sm`, 1.5rem padding at `sm` and
above, and 1rem top and bottom margins. The default `variant="outlined"` has a
border and subtle ring; `variant="elevated"` adds the theme-aware shared card shadow.

Supply headings, content, and actions as children. The card adds no interactive
role or Tab stop; use a `Link` or `Button` inside it for navigation or actions.
Consumers own semantic landmarks and responsive grid layouts. When a grid owns
the gaps, use `style={{ marginBlock: 0 }}` on cards to avoid extra vertical space.
Storybook includes both variants, composed actions, and a responsive grid, with
the Theme toolbar available for light/dark previews.

```tsx
<Card variant="elevated">
  <h2 className="mb-ui-2 text-lg font-semibold">Project overview</h2>
  <Text as="p">Review the latest updates from your team.</Text>
  <Link href="mailto:hello@example.com">Contact the team</Link>
</Card>
```

### Step progress

`Stepper` renders a labeled navigation landmark with an ordered list of steps. It
exports `StepperProps`, accepts native `nav` props (including `className`, `style`,
and `ref`), and requires an accessible `aria-label`. `currentStep` is a zero-based
index; completed steps show a check and the current step exposes
`aria-current="step"`. The steps are informational and do not navigate when
activated. Consumers own workflow transitions and can add local styling with
`className`. Set `--ui-stepper-current-color`,
`--ui-stepper-current-background`, `--ui-stepper-current-ring`, and
`--ui-stepper-current-text` on the component root to customize the current step
colors.
The default current step uses `--ui-accent` background with contrasting `--ui-on-accent`
text in both themes (light `#f5f7f6` on `#145a43`; dark `#0b0f0d` on `#6ee7b7`), and
completed steps use `--ui-status-success-surface` with a `--ui-border-default` border.

```tsx
import { Stepper } from '@portfolio/ui';

<Stepper
  aria-label="Application progress"
  steps={['Details', 'Documents', 'Review']}
  currentStep={1}
/>;
```

### Links

`Link` renders a themed, underlined native `<a>` and exports `LinkProps`. It accepts
native anchor props, including `href`, `target`, `rel`, `download`, `className`,
`style`, and `ref`, with visible keyboard focus and reduced-motion support.
Use it for external URLs, cross-app navigation, fragment links, and downloads.
It uses browser navigation and needs no router provider. Use `LinkButton` from
`@portfolio/ui/router` for button-styled React Router navigation.

```tsx
<Link href="mailto:hello@example.com">Contact me</Link>
<Link href="https://example.com" target="_blank" rel="noopener noreferrer">
  Visit example.com (opens in a new tab)
</Link>
```

### Dropdown selection

`Dropdown` renders a themed native `<select>` and exports `DropdownProps`. It
accepts native select props, including `value`, `defaultValue`, `onChange`,
`required`, `disabled`, `multiple`, `name`, `form`, and `ref`. Supply `<option>`
and optional `<optgroup>` children; the browser handles keyboard navigation and
the picker. With `multiple` or a `size` greater than one, it renders a native
listbox. `DropdownOption` wraps a native `<option>`, forwards its native props,
and applies the shared surface and text colors. Use an empty-value option for a
placeholder and `required` for native validation. Consumers own labels, help
text, and validation messages.

```tsx
<label htmlFor="language">Language</label>
<Dropdown id="language" name="language" defaultValue="" required>
  <DropdownOption value="" disabled>Choose a language</DropdownOption>
  <DropdownOption value="en">English</DropdownOption>
  <DropdownOption value="fil">Filipino</DropdownOption>
</Dropdown>
```

### Virtualized dropdown selection

`VirtualizedDropdown` from `@portfolio/ui/virtualized` provides a custom single-select
combobox for large, flat option arrays. It exports `VirtualizedDropdownProps` and
`VirtualizedDropdownOption`. Each option has a unique string `value`, a string
`label` used for display and typeahead, and an optional `disabled` flag. It uses
the existing optional TanStack Virtual peer and renders the visible options plus
overscan and the active option. The core `@portfolio/ui` entry point remains
independent of virtualization.

The shared `useVirtualizedList` hook also accepts TanStack's optional
`rangeExtractor` and `initialRect` settings for custom collection renderers.

```tsx
import { VirtualizedDropdown } from '@portfolio/ui/virtualized';

const records = Array.from({ length: 10000 }, (_, index) => ({
  value: String(index + 1),
  label: `Record ${index + 1}`,
}));

export function RecordPicker() {
  return (
    <div>
      <label htmlFor="record">Record</label>
      <VirtualizedDropdown
        id="record"
        name="record"
        options={records}
        defaultValue="5000"
        placeholder="Choose a record"
        required
      />
    </div>
  );
}
```

Use `value` and `onValueChange(value)` for controlled selection, or `defaultValue`
for internal state. Keep the options array stable when possible. Button props,
including `ref`, `className`, `style`, and accessible names/descriptions, apply to
the trigger. Supply a visible label and an `id`, or an accessible name through
ARIA. Translate `placeholder`, `emptyMessage`, and option labels in the consumer.
`height` caps the popup at 240px by default; `optionHeight` defaults to a fixed
40px and `overscan` to five rows. Long labels truncate visually but retain their
full accessible text and a native tooltip.

Arrow keys open and navigate the list, skipping disabled options. Home/End jump
to the first/last enabled option. Typing matches option labels; repeated letters
cycle matches, and the search buffer resets after 700ms. Enter, Space, or Tab
commits the active option; Tab continues normal focus navigation. Escape, clicking
the trigger again, or moving focus/clicking outside dismisses without committing.
DOM focus stays on the trigger, and the active option remains mounted for
`aria-activedescendant` even while pointer scrolling moves it outside the viewport.

`name` and `form` connect a visually hidden native select containing only the empty
and selected values to form submission. `required` uses native constraint
validation, focuses the visible trigger on failure, and displays the browser's
localized validation message. Use nonempty values for required choices. The form
proxy stays out of the accessibility tree and Tab order. Native form reset restores
an uncontrolled default, retains a controlled value, and respects canceled resets.
`onInvalid` receives the proxy select's validation event. Consumers can also supply
`aria-invalid` and `aria-describedby` for application validation.

The popup inherits the trigger's theme subtree, opens above when space below is
insufficient, and adjusts its height to the viewport. Its ancestors must allow
overflow because it renders in the component tree. Storybook includes 10,000-option,
controlled, form, disabled, invalid, empty, and long-label examples. Custom combobox
screen-reader behavior still needs manual verification with the assistive
technologies supported by the consuming application.

### File selection

`FileUpload` renders a themed native `<input type="file">` and exports
`FileUploadProps`. It supports native props such as `accept`, `multiple`, `required`,
`disabled`, `name`, `form`, and `ref`. Read selected files from
`event.currentTarget.files` in `onChange`, or submit them through the owning form.
File inputs remain uncontrolled, so `type`, `value`, and `defaultValue` are excluded
from its props. The browser supplies the picker button text and selected file names.
The consuming app owns validation and uploading; `accept` is a picker hint.

```tsx
<label htmlFor="attachments">Attachments</label>
<FileUpload
  id="attachments"
  name="attachments"
  accept="image/*,.pdf"
  multiple
  aria-describedby="attachments-help"
  onChange={(event) => {
    const files = Array.from(event.currentTarget.files ?? []);
    console.log(files);
  }}
/>
<p id="attachments-help">Choose images or PDF documents.</p>
```

## Styling

Consumer setup requires all three pieces below: Tailwind, the shared stylesheet,
and an `@source` rule for shared component classes. The base stylesheet is
optional for an external consumer, but every app in this repository imports it.

Each consuming app imports Tailwind once, followed by the UI stylesheet, and registers component sources with `@source`:

```css
/* apps/portfolio/src/app/styles/globals.css */
@import 'tailwindcss';
@import '@portfolio/ui/styles.css';
/* Optional: document defaults and shared interactive-card behavior */
@import '@portfolio/ui/base.css' layer(base);

/* Relative to this stylesheet; adjust the depth for each app */
@source '../../../../../packages/ui/src/components';
```

The main stylesheet provides green and black themes with separate light and dark tokens. Dark mode uses background `#0b0f0d`, surface `#111715`, primary green `#145a43`, hover green `#0f4a37`, primary text `#f5f7f6`, secondary text `#a7b0ac`, and borders `#22302a`. Light mode uses background `#f6f8f7`, white surfaces, the same primary greens, primary text `#101815`, secondary text `#4b5c56`, and borders `#d9e2de`. Success, warning, and error states share the palette and remain identified by their text and icons. The optional base stylesheet applies document defaults and shared interactive-card behavior. Components may import scoped CSS Modules; global tokens and base styles require explicit stylesheet imports. Page layout stays in the app.

Shared controls adapt the sanitiser's compact styling: default buttons have a
42px minimum height, 12px semibold text, 12px by 19px padding, a 9px content gap,
and 16px icons. Secondary buttons use the default surface with a muted hover
surface. The `rounded-ui-control`, `rounded-ui-field`, and `rounded-ui-panel` utilities map to
7px, 5px, and 10px tokens respectively. Buttons use the control radius, fields
use the field radius with 10px padding, and cards use the panel radius. Fields
retain `text-base` sizing; fields and body `Text` use a 1.7 line height.
The optional base stylesheet supplies the canvas background, inherited form
fonts and colors, touch defaults, hidden-element handling, and visible focus
for links, buttons, fields, and disclosure summaries. Components keep their own
focus, disabled, and invalid states. The sanitiser retains its page typography,
workflow layout, and context-specific compact field sizing.

Set `data-ui-theme="light"` or `data-ui-theme="dark"` on the document root. Shared component colors, semantic `ui-*` Tailwind utilities, and the Tailwind `dark:` variant follow that attribute. Tokens also support themed subtrees; portaled dialogs inherit their theme from the document root. Use semantic color utilities such as `bg-ui-surface`, `text-ui-text-muted`, `border-ui-border`, `bg-ui-accent`, and `text-ui-error` for app UI so palette changes stay centralized. Palette primitives are for defining shared theme tokens and content-specific artwork.

The portfolio, sanitiser, and Storybook all import these styles and
register the shared component sources. The portfolio uses the shared `Button`
for its theme toggle and `LinkButton` for route actions. The `ThemeProvider`
controls light and dark mode; page layout stays in the app, and `RevealSection`
owns scroll observation.

`Button` defaults to `size="default"` and also supports `size="icon"` for a compact,
round icon control. Supply an accessible name with `aria-label` when its content
is only an icon. Both sizes share the same variant, focus, disabled, and
reduced-motion styles. `ButtonSize` is exported from `@portfolio/ui`.

### Motion utilities

Motion is opt-in through utility classes; importing the stylesheet does not
animate elements on its own. Storybook's **Shared UI / Motion** stories show the
drift, flip, and reveal effects in both themes.

| Utility                 | Behavior                                                            |
| ----------------------- | ------------------------------------------------------------------- |
| `motion-enter`          | Content entry over 220ms                                            |
| `motion-backdrop-enter` | Backdrop fade over 180ms                                            |
| `motion-reveal`         | Fade and upward entry over 650ms, controlled by `data-reveal-state` |
| `motion-drift`          | Continuous drift and scale over an alternating 18s cycle            |
| `motion-flip`           | Continuous perspective rotation over a 2s cycle                     |

For `motion-reveal`, set `data-reveal-state="hidden"` only after observation is
available, then set it to `"visible"` when the element enters the viewport. An
unset state leaves content visible. The utility supplies the styles, and
`RevealSection` manages observation and cleanup. Reduced motion disables all of
these effects and keeps reveal content visible even if its state is still
`"hidden"`.

`RevealSection` renders a native `<section>`, accepts native section props including
`ref`, and adds the `motion-reveal` class and `data-scroll-reveal` marker. It exports
`RevealSectionProps`. It observes itself when the browser supports
`IntersectionObserver` and reduced motion is not requested. It starts hidden only
when below the fold, then changes to visible on intersection. It clears its state
when unmounted and stays visible when observation is unavailable or reduced motion
is requested. Storybook includes a semantic section example.

Use `[animation-delay:-9s]` alongside `motion-drift` to offset a second element by
half a cycle. Animation definitions live in `src/styles/utilities/motion.css`;
app-specific positioning and colors stay with their consuming elements.

## Accessibility responsibilities

`TextInput`, `TextArea`, `Dropdown`, and `FileUpload` provide field styling and native props. Consumers supply a visible label, a stable `id`, and any help or error text. Connect messages with `aria-describedby` and set `aria-invalid` for invalid values; the components do not generate labels or validate input.

Invalid fields use `ui-error-border` for red borders and focus rings and `ui-error`
for dark red text. The dark theme uses lighter reds for contrast. These styles
also apply to `VirtualizedDropdown`. Use `text-ui-error` for consumer-owned error
messages and invalid labels.

`PopupDialog` renders into `document.body` and manages keyboard focus, Escape dismissal, and body scroll locking. Supply a heading whose `id` matches `labelledBy`, a translated `closeLabel`, and an `onClose` handler, along with optional `<section>` props such as `aria-describedby` and `ref`. Use `initialFocusRef` and `returnFocusRef` when the default focus targets do not fit the interaction. Keep a visible close control in the dialog content and verify focus restoration when its trigger can unmount.

`onClose` can be an inline callback: updating it preserves the current dialog focus
and scroll lock. Escape and backdrop clicks use the latest callback. The
**Editable Content** story demonstrates typing into a controlled field while its
parent rerenders.

Default initial focus and Tab wrapping skip disabled, hidden, inert, and
negative-tab-index controls. When `initialFocusRef` targets a heading or focus is
on the panel, Tab moves to the first available control and Shift+Tab moves to the
last. With no available controls, Tab keeps focus on the panel. The **Keyboard
Focus** story demonstrates heading focus and a disabled action.

## Structure and checks

Core exports live in [src/index.ts](src/index.ts); router and virtualized exports have their own entry points listed in [package.json](package.json). Components, tests, and stories live in `src/components/`; tokens, themes, and utilities live in `src/styles/`. Import public package entry points from apps rather than reaching into package internals.

Run `npm run dev:storybook` from the repository root for the component catalog. Its Theme toolbar switches document themes, including portaled dialogs and toasts.

Run `npm run test --workspace=@portfolio/ui` for component tests and `npm run lint` for Oxlint. `npm run typecheck` checks UI source and tests via `@portfolio/ui`, stories via `@portfolio/storybook` (`packages/ui/tsconfig.json` excludes `src/**/*.stories.tsx`), and consuming apps; `npm run build` builds the consuming apps and Storybook. The package is intended for this workspace's bundler-based consumers; publishing would require a separate distribution strategy.
