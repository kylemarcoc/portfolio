# Component guidelines

## Component design and ownership

- Prefer focused function components. Keep render and hooks pure, pass props
  as read-only inputs, and let React call components through JSX. Call hooks
  such as `useState` and custom hooks at the top level of a component or hook,
  before conditional returns. See the [Rules of React](https://react.dev/reference/rules).
- Keep route and feature components responsible for data, app-specific copy,
  and workflow decisions. Put request details in feature adapters and use
  hooks or a route to connect data to the UI. Keep straightforward interaction
  logic with its markup. See [API design](api-design.md#ownership-and-file-layout).
- Split a component when parts change independently, have distinct
  interaction contracts, or can be tested more clearly on their own. For
  example, split a record editor from its read-only history when they have
  separate state and actions. Use responsibility and readability to guide
  extraction, regardless of line count.

### Placement and naming

| Owner               | Where components belong                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Route or app        | Page composition, app providers, shell layout, navigation, and translated app copy. Use the existing Vite `routes/` or Next.js `app/` structure. |
| Feature             | UI with feature terminology, state, or business rules. Use the feature root for a small feature and `components/` as it grows.                   |
| App-local shared UI | Use `src/shared/components/` for domain-independent UI with a concrete second consumer in one app. This layer is a target convention.            |
| Cross-workspace UI  | Use `packages/ui/src/components/` for primitives and layouts that work across apps without app dependencies.                                     |

Keep small components in single files. Add a folder when styles, stories,
tests, or private supporting pieces need colocation. The tree shows a proposed
Vite feature and app-local shared layout alongside the existing UI package
pattern. Shared layouts accept content and actions from their callers.

```text
apps/<vite-app>/src/
├── features/users/components/
│   ├── UserTable.tsx
│   ├── UserForm.tsx
│   ├── UserForm.test.tsx
│   └── UserCard.tsx
└── shared/components/
    ├── ui/StatusBadge.tsx
    └── layouts/Sidebar.tsx

packages/ui/src/components/Button/
├── Button.tsx
├── Button.types.ts
├── Button.module.css
├── Button.stories.tsx
├── Button.test.tsx
└── index.ts
```

Use PascalCase identifiers for components. Vite apps and shared UI use
`ComponentName.tsx`, PascalCase component folders, and `useSomething.ts` for
custom hooks. Match the component filename stem in `ComponentName.test.tsx`
and `ComponentName.stories.tsx`. The sanitiser keeps kebab-case component and
hook filenames and Next.js reserved filenames. Its exported component and
hook names still use `ComponentName` and `useSomething`.
See [Coding standards](coding-standards.md#naming).

Use explicit public exports when another feature or workspace needs a supported
component or type. Within a component folder, import directly from local
modules. Keep public re-exports at the owning boundary and app integrations
out of shared UI. See [Architecture](architecture.md#imports-and-cross-feature-communication)
and [Feature structure](feature-structure.md#boundaries-and-public-apis).

## Props and refs

- Define named prop types for reusable contracts and infer return types where
  clear. Base native wrappers on the element they render, using
  `ComponentPropsWithRef<'button'>` when forwarding a button ref or
  `ComponentPropsWithoutRef` when there is no supported ref. Forward supported
  native attributes, including form, event, and ARIA props, to that element.
  Include `children` when the component accepts caller content.
- Use discrete `variant` and `size` options for visual alternatives. Keep
  independent flags such as `disabled` and `loading` and define how they
  interact. Use a discriminated union when one mode requires props that are
  invalid in another. Use type narrowing to handle each mode safely.
- For fields, let the parent drive a controlled `value` or `checked` with an
  update handler, or initialize an uncontrolled field with `defaultValue` or
  `defaultChecked`. Keep that ownership stable for the field's lifetime.
  See [React input props](https://react.dev/reference/react-dom/components/input).
- The UI package supports React 19. A function component can receive `ref` as
  a prop and pass it to the underlying element. Preserve the element a public
  ref points to and expose refs for concrete needs such as focus or form
  registration. Keep an established `forwardRef` wrapper where compatibility
  requires it. See [React 19 ref as a prop](https://react.dev/blog/2024/12/05/react-19#ref-as-a-prop).

This illustrative feature field uses the shared native input and makes the
two ownership modes explicit. Callers supply a localized label.

```tsx
import type { ComponentPropsWithRef } from 'react';
import { TextInput } from '@portfolio/ui';

type SearchInputProps = Pick<
  ComponentPropsWithRef<'input'>,
  'name' | 'disabled' | 'placeholder' | 'ref' | 'aria-describedby'
>;

type SearchFieldMode =
  | {
      mode: 'controlled';
      value: string;
      onValueChange: (value: string) => void;
      defaultValue?: never;
    }
  | {
      mode: 'uncontrolled';
      defaultValue?: string;
      value?: never;
      onValueChange?: never;
    };

type SearchFieldProps = SearchInputProps & SearchFieldMode & { label: string };

export function SearchField({
  label,
  mode,
  value,
  defaultValue,
  onValueChange,
  ...inputProps
}: SearchFieldProps) {
  return (
    <label>
      {label}
      <TextInput
        {...inputProps}
        type="search"
        value={value}
        defaultValue={defaultValue}
        onChange={
          mode === 'controlled' ? (event) => onValueChange(event.currentTarget.value) : undefined
        }
      />
    </label>
  );
}
```

## Reuse, hooks, and composition

- Compose primitives through children and props. The storefront
  [cart dialog](../apps/storefront/src/features/cart/components/CartDialog.tsx)
  supplies cart content and actions to the shared `PopupDialog`.
- Use named slots when callers need to fill distinct regions such as actions
  and content. Consider compound components only when separately composed
  parts must coordinate state or behavior. Keep explicit props for nearby
  consumers and consider scoped context when many distant descendants need
  the same concern. Promote a feature component only when a concrete second
  use can share its semantics, props, and behavior without feature copy,
  providers, or business rules.
- Keep local state with its consumers. Compute derived values during render
  and use effects for synchronization with external systems. See
  [State management](state-management.md#choosing-a-state-owner).
- Extract a custom hook when stateful behavior has a clear interface or needs
  to be reused. A hook can own headless behavior such as a keyboard interaction
  shared by different presentations. Keep one-off handlers and small render
  calculations inline and extract pure calculations as ordinary functions when
  they need a name or independent tests. Keep feature hooks in their feature.
  `useToast` and `useVirtualizedList` are examples of package-level shared hooks.

## Shared UI

- Import reusable components through `@portfolio/ui`. Use
  `@portfolio/ui/router` for React Router integration and
  `@portfolio/ui/virtualized` for virtualized components. Keep their optional
  peers out of the core entry point. Next.js owns sanitiser navigation.

| Primitive                               | Contract to preserve                                                                                                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`                                | Use the native button for actions. Its default is `type="button"`. Opt in to submit explicitly. `loading` prevents activation and preserves the accessible name. Use links for navigation. |
| `TextInput`, `TextArea`, `FileUpload`   | Preserve native input behavior, field attributes, and refs. Compose accessible labels, hints, and validation messages at the call site.                                                    |
| `PopupDialog`                           | Compose the title, content, and visible close control in the caller. The primitive owns the portal, focus handling, Escape, and scroll locking.                                            |
| `Card`, `Container`, `Header`, `Footer` | Keep surfaces, widths, and landmarks reusable. Callers supply meaningful headings, content, and actions. Put activation on a link or button within a card.                                 |

See the [shared UI README](../packages/ui/README.md) for public exports,
stylesheet integration, and individual component contracts.

## Styling, themes, and variants

- Compile Tailwind once per consumer, import `@portfolio/ui/styles.css` and
  `@portfolio/ui/base.css`, and register the shared component sources with
  `@source`. The base stylesheet is optional for consumers outside the monorepo.
  The portfolio's global stylesheet only loads shared styles and registers sources.
- Use Tailwind CSS v4's CSS-first setup. Reuse the package's semantic
  `--ui-*` variables and utilities such as `bg-ui-surface` and `gap-ui-4`
  for colors, spacing, and typography. Keep palette values in shared UI and
  page and feature styles within the owning app.
- Map typed variants to complete class names or component CSS classes. Keep the
  mapping with the component and share it only across primitives that use the
  same design. Reuse nearby style helpers and follow the existing CSS Modules
  pattern for scoped selectors, animations, or coordinated interaction
  states. See [Tailwind source detection](https://tailwindcss.com/docs/detecting-classes-in-source-files)
  and [theme variables](https://tailwindcss.com/docs/theme).
- When exposing `className`, document which element receives it. Merge it with
  required base classes and use it for caller layout or supported overrides.
  Class string order does not determine CSS precedence. Keep conflicting
  utilities out of one class list and use the cascade layers or an existing
  variant to define precedence. `Button` uses a CSS Module in the
  `components` layer, where consumer utilities can override defaults.
- Start with a narrow layout, let labels wrap, and verify interaction and
  readability at wider breakpoints. Use semantic tokens to carry theme changes.
  Set `data-ui-theme` on the document root so portaled components inherit the
  theme. The shared `dark:` variant uses this attribute. The portfolio also
  maintains the `dark` class. Storefront and sanitiser set the light theme.

## Interaction and accessibility

- Use native semantics for controls and landmarks. Provide keyboard access
  and visible, unobscured focus. Give fields visible labels, name icon-only
  controls, hide decorative icons, and use ARIA to convey state or relationships
  that native markup does not express. Associate validation messages with the
  field using `aria-describedby` and mark invalid fields with `aria-invalid`.
- Preserve loading, empty, error, disabled, and invalid states. Use native
  `disabled` when available. Keep the action's accessible name during loading
  and announce relevant asynchronous updates with a persistent status region.
  Reserve alerts for urgent messages. See [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- Give dialogs an accessible title, intentional initial focus, Tab and Shift+Tab
  containment, Escape dismissal, a close button, and focus restoration to the
  trigger or a logical successor if the trigger disappears. Keep background
  content inoperable while a modal is open. `PopupDialog` portals to
  `document.body` and locks scrolling. Verify keyboard behavior and theme
  when changing the dialog or trigger. See the
  [WAI-ARIA modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).
- Keep layouts, language controls, and theme controls usable at narrow viewport
  widths. Preserve reduced-motion behavior. `RevealSection` keeps content
  visible when reduced motion is requested or observation APIs are unavailable.

## Storybook, testing, and performance

- Storybook discovers stories under `packages/ui/src/components/`.
  Add or update colocated stories when changing shared variants or public
  behavior. Use typed Component Story Format, args and controls, and
  `tags: ['autodocs']` for reusable components that benefit from generated
  documentation. See [Storybook configuration](../apps/storybook/.storybook/main.ts),
  [typed stories](https://storybook.js.org/docs/writing-stories/typescript), and
  [Autodocs](https://storybook.js.org/docs/writing-docs/autodocs).
- Show meaningful states such as disabled, loading, empty, invalid, and
  error where the component supports them. For interactions, use a small
  stateful story wrapper or a `play` function when it makes the behavior
  easier to verify. Use fixtures and minimal decorators in place of production
  services. The Theme toolbar applies shared styles to both themes, including
  portals. Cover private feature UI with colocated tests when appropriate.

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@portfolio/ui';

const meta = {
  component: Button,
  tags: ['autodocs'],
  args: { children: 'Save changes' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};
export const Pending: Story = { args: { loading: true } };
```

- Test user-visible behavior with Vitest and React Testing Library where
  configured. Query by role and accessible name, reuse the owning workspace's
  test setup and providers, and assert the effect of user actions. Exercise
  keyboard navigation, focus restoration, form errors, and pending or disabled
  actions where relevant. Snapshots can supplement explicit behavior
  assertions. See [Testing strategy](testing-strategy.md#frontend-validation).
- Keep updates scoped to the components that need them. Use memoization or
  stabilize props when profiling shows expensive repeated work. Consider lazy
  loading a heavy component that is outside the initial user path when the
  measured savings justify the boundary and its fallback. See
  [Performance](performance.md).

## Anti-patterns and incremental adoption

| Pattern to avoid                                                             | Preferred approach                                                                                      |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| One component owns unrelated presentation, data access, and workflows        | Compose focused views and keep requests and business operations in the owning feature.                  |
| A generalized primitive has feature-specific rules, or many boolean variants | Keep workflow composition in the feature. Use typed variants and a small composition API for shared UI. |
| Effects mirror props, query results, or render-time calculations into state  | Keep one owner. Derive display values during render and use an explicit draft when editing.             |
| Memoization added by default                                                 | Profile the interaction and fix the update source first.                                                |
| Internal files import their own public barrel, creating a cycle              | Import sibling files directly and reserve the barrel for external callers.                              |
| A clickable generic element imitates a control                               | Use a native button or link with keyboard and focus behavior built in.                                  |

Apply these conventions to new or substantially modified components. Keep
working code in place until there is a reason to change it. Preserve public
props, refs, interaction, and visual behavior during incremental extraction.
Record justified exceptions near the affected boundary or contract. Consult
the manifests and lockfile when a new API depends on a specific version.

### Current patterns and follow-up

The installed versions match the lockfile for React and React DOM 19.3.1,
TypeScript 7.0.2, Tailwind CSS 4.3.5, Storybook 10.6.6, Vitest 5.1.0, and
React Testing Library 16.3.3. Vite apps and shared UI use jsdom 30.1.3.
The sanitiser keeps its app stylesheet and uses Node-based workflow tests.
See the [lockfile](../package-lock.json) and
[Testing strategy](testing-strategy.md#frontend-validation).

- The storefront shop page currently writes catalog query results into the
  cart's mutable stock data in an effect and handles both cart actions and
  catalog presentation. As the route grows, move coordinated cart behavior
  behind its feature contract and resolve the stock data's ownership before
  removing the effect. Preserve the demo fallback and stock limits.
  See [ShopPage](../apps/storefront/src/routes/ShopPage/ShopPage.tsx)
  and [Storefront state](state-management.md#storefront).
- The shop's pending and error notices are conditional text blocks without an
  explicit live-region contract. Review async announcements when revising
  those states, including the distinction between a failed load and an empty
  catalog. See [ShopPage](../apps/storefront/src/routes/ShopPage/ShopPage.tsx)
  and [Storefront API behavior](api-design.md#storefront).
- `PopupDialog` wraps keyboard tabbing but does not explicitly make the
  background inert. When revisiting modal behavior, verify background isolation
  with assistive technology and choose an approach that preserves dismissal,
  portals, and focus restoration. See
  [PopupDialog](../packages/ui/src/components/PopupDialog/PopupDialog.tsx).
- App-local `shared/components/` and finer subfolders are optional future
  organization. Add them as reuse warrants. Keep the existing package exports,
  sanitiser filenames, and theme entry points as documented.

## Portfolio layout

[AppLayout](../apps/portfolio/src/app/layout/AppLayout.tsx) renders `AppHeader`
before the route outlet and `AppFooter` after it using shared landmarks. The
header shows the profile name as a home link and keeps theme and language
controls available on both the home and not-found routes. The footer shows the
profile and a translated “Powered By” label with React, React Hook Form,
TypeScript, Vite, and Tailwind CSS badges.

The shared `Container` supplies the home page's width and responsive gutters.
Semantic sections own their headings and navigation targets. `RevealSection`
supplies reveal behavior. Employer entries use muted `Card` surfaces, and the
contact section pairs direct links with a message form inside a shared `Card`.
