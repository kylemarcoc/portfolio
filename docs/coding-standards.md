# Coding standards

## TypeScript

- Use TypeScript for application and shared UI code. Keep `strict` enabled in
  the [shared compiler configuration](../packages/tsconfig/base.json). The
  sanitiser PDF engine and its supporting modules use JavaScript (`.mjs`).
- Let TypeScript infer straightforward local values and implementation return
  types. Name public prop, input, and result types where callers need a contract.
  Use interfaces for object contracts that extend other props and type aliases
  for unions or derived types. Reuse the owning module's types.
- Reserve explicit `any` for a documented integration constraint. Use `unknown`
  for values that have yet to be checked and narrow them before use. Handle null
  and missing values with a guard or a supported default. An unavoidable type or
  non-null assertion needs a nearby explanation of the invariant that makes it safe.
- Validate external data before using it as a domain type. Use an existing schema
  or a focused guard at the boundary that owns the input. The sanitiser's Server
  Actions use Zod, and complex forms can pair React Hook Form with Zod where
  adopted. See [API design](api-design.md) and
  [State management](state-management.md#form-state) for validation contracts.

Validate a quantity before passing it to feature code.

```ts
export function parseQuantity(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) {
    return value;
  }
  return undefined;
}
```

## Naming

Use these defaults for new code and preserve the workspace exceptions below.

| Item                        | Convention                                                                        |
| --------------------------- | --------------------------------------------------------------------------------- |
| Component names             | PascalCase, such as `GameBoard`                                                   |
| Component files             | PascalCase `.tsx`, such as `GameBoard.tsx`                                        |
| Custom hook names           | camelCase with a `use` prefix, such as `useTicTacToeGame`                         |
| Custom hook files           | Match the camelCase hook name, such as `useTicTacToeGame.ts`                      |
| Client store files          | Match the store hook name (`useFiltersStore.ts` in Vite, kebab-case in sanitiser) |
| Runtime schema files        | kebab-case `*.schema.ts` (or feature-root `schemas.ts` as in sanitiser)           |
| Functions and variables     | camelCase, such as `evaluateBoard` or `buildMailtoHref`                           |
| API modules                 | camelCase function exports, such as `fetchPagePreview`, in kebab-case files       |
| Types and interfaces        | PascalCase, such as `GameBoardProps`                                              |
| Feature and utility folders | kebab-case, such as `tic-tac-toe/`                                                |
| Non-component utility files | kebab-case `.ts`, such as `game-engine.ts`                                        |
| Constants                   | `UPPER_SNAKE_CASE` for fixed keys and limits, camelCase for ordinary values       |
| Guides in `docs/`           | kebab-case `.md`, such as `coding-standards.md`                                   |

- Vite apps and shared UI use PascalCase component folders and files. The
  sanitiser uses kebab-case feature files such as `upload-step.tsx` and
  `use-sanitiser-workflow.ts`. Exported component and hook names use
  `UploadStep` and `useSanitiserWorkflow`. Keep framework filenames such
  as `page.tsx`, `layout.tsx`, and `route.ts`. See [Feature structure](feature-structure.md).
- Kebab-case filenames are a new default for API and utility modules. Existing
  camelCase files such as `contactMailto.ts` may retain their names.

## Imports and code clarity

- In new modules, group built-in and third-party imports first, followed by
  workspace packages, app aliases, and relative imports. Preserve the order of
  side-effect imports when it affects initialization or styling.
- Use `import type` for type-only imports or inline `type` when importing a
  type alongside values from the same module. Use `@/` for `src/`-rooted imports
  in portfolio and sanitiser where it clarifies ownership. Use relative imports
  within a feature. Storybook and `@portfolio/ui` use relative imports for their
  own modules.
- Prefer explicit named exports for reusable code. Use default exports where
  the framework or an existing integration expects them. Across feature and
  workspace boundaries, import through declared public entry points. Keep
  feature dependencies one-way and acyclic. See [Architecture](architecture.md#imports-and-cross-feature-communication).

```ts
import { useSearchParams } from 'react-router-dom';
import { Button } from '@portfolio/ui';
import { TicTacToeGame } from '@/features/tic-tac-toe';
```

## React

- Prefer function components and hooks. Keep each component focused on a single
  UI responsibility and compose through props and children. See
  [Component guidelines](component-guidelines.md) for reuse and hook extraction.
- Call hooks such as `useState` and custom hooks at the top level of a component
  or custom hook, before conditional returns. Keep hooks outside loops, conditions,
  and callbacks.
- Keep one source of truth and calculate derived values during render. Put
  interaction-driven work in event handlers and use `useEffect` to synchronize
  with external systems. Follow [State management](state-management.md) for state
  ownership.
- Add memoization for measured render cost or when a consumer needs stable
  identity. Give rendered collections stable keys from the items, such as
  `key={item.id}`. See [Performance](performance.md) for measurement and virtualization.
- Prefer JSX for elements, including intrinsic tags selected through a
  capitalized variable. Use `createElement` when JSX cannot express the operation.
- Components target React 19 and accept `ref` as a prop. Check the workspace
  manifest and lockfile before using a newer API. Shared components must work
  with the `react` peer range in the [UI manifest](../packages/ui/package.json).
- Keep the workspaces on one React version. Only upgrade React when requested.
  Upgrade it across workspaces together and check compatibility with
  `react-dom`, Next.js, Storybook, and Testing Library.

## Styling

- Use the existing Tailwind setup. Portfolio and Storybook use the
  Vite plugin, while sanitiser uses PostCSS and its app stylesheet. Follow nearby
  CSS Modules for scoped shared component styles.
- Reuse `@portfolio/ui` components and semantic `ui-*` utilities or `--ui-*`
  tokens. Keep reusable styling with its owning component and page-specific
  layout in the app. Preserve narrow-screen usability, keyboard focus, and
  reduced-motion behavior. See [Component guidelines](component-guidelines.md)
  for stylesheet integration and accessibility.

## Code quality and tooling

- Name functions after the work they do and keep them focused on one operation.
  Reuse reducers, selectors, validators, and helpers that already express the
  same behavior. Extract a helper when its name makes a distinct operation easier
  to understand or when there is a concrete reuse case.
- Handle failures explicitly. Narrow caught values before reading their fields,
  and recover with a documented fallback or pass the failure to the owning error
  handler. Remove dead code and unused imports or dependencies in the scope of the change.
- Follow [Prettier](../.prettierrc.json) for two-space indentation, single quotes
  in JavaScript and TypeScript, semicolons, trailing commas, and LF line endings.
  Format changed files only. The root lint script uses [Oxlint](../.oxlintrc.json),
  which checks the Rules of Hooks and restricts common boundary-crossing imports.
  Select checks using the [testing strategy](testing-strategy.md#choosing-checks).

## Dependencies and review

- Use npm and the committed root lockfile. Justify a new dependency by explaining
  what it provides beyond existing code or packages. Add it to the owning workspace.
  Follow the [install instructions](../README.md#install) for the supported Node
  and npm versions and [Security](security.md#dependency-overrides) when changing
  a security override.
- Use short lowercase commit subjects and add a scope when helpful, as in
  `fix(sanitiser): preserve review selection`. Pull requests describe the change
  and its user impact, record checks actually run, link an issue when applicable,
  and include screenshots for visible UI changes.

## Migration and exceptions

Apply these standards to new and substantially modified code. Migrate older
files incrementally during focused changes. Rename a file when doing so serves
the change, and preserve public entry points for existing callers. When a
framework, tool, or compatibility requirement calls for an exception, record
the reason near the affected code or boundary. For a temporary exception,
record what would allow its removal.

Import grouping, filename conventions, type-only import style, and the safety
of individual assertions rely on code review. Oxlint checks dependency cycles
through `import/no-cycle`. See
[Architecture](architecture.md#exceptions-and-incremental-adoption) for lint
coverage of import boundaries.
