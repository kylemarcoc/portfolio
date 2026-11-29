# React, Hooks, and Tailwind CSS

## Components and Hooks

- Keep rendering pure and props and state immutable. Call conventional
  Hooks unconditionally at the top level of a component or custom Hook. For
  APIs with special rules such as React's `use`, consult the version-matched
  reference. Keep the Hooks lint rules enabled where configured.
- Derive values during render when they can be computed from current inputs.
  Put user-triggered work in event handlers. Use effects to synchronize with
  external systems, with complete dependencies and cleanup where applicable.
  Check the behavior in Strict Mode when enabled.
- Keep state near its consumers and lift it when coordination requires it.
  Use stable domain identifiers as list keys. Extract custom Hooks when they
  capture a coherent behavior and make a component easier to understand.
- Use memoization, deferral, or virtualization when profiling or a known
  integration requirement justifies the cost. Check whether React Compiler is
  enabled before adding manual memoization.

[Rules of React](https://react.dev/reference/rules),
[Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks),
[You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect),
[React Compiler](https://react.dev/learn/react-compiler/introduction)

## Styling and interaction

- Use the project's Tailwind integration and shared design tokens. Check the
  installed major and supported browsers before choosing theme or configuration
  syntax. Reuse components for repeated UI behavior or meaningful variants.
- Keep generated class candidates detectable. Map variants to complete class
  names. Use CSS custom properties or inline styles for genuinely dynamic
  values when tokens or finite variants are insufficient. Check source
  detection when shared workspace packages contain classes.
- Start with semantic controls and labels. Provide visible focus and an
  accessible name for icon-only controls. Verify keyboard use, dialog focus
  management, text contrast, responsive overflow, and reduced-motion behavior
  for affected interactions.

[Tailwind theme variables](https://tailwindcss.com/docs/theme),
[Class detection](https://tailwindcss.com/docs/detecting-classes-in-source-files),
[Responsive design](https://tailwindcss.com/docs/responsive-design),
[Tailwind compatibility](https://tailwindcss.com/docs/compatibility),
[WAI keyboard interface guidance](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)
