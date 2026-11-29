# TypeScript Guardrails

## Scope and ownership

TypeScript owns compile-time contracts across React components, hooks, schemas, API clients, tests, and config files. Compile-time types complement—but never replace—runtime validation at untrusted boundaries ([Zod](zod.md)).

## Guardrails

### Do

- **Enable `strict` mode** (`strict: true`, `noUncheckedIndexedAccess` where adopted) in `tsconfig.json` and run `tsc --noEmit` in every verification pass. Include bundler client types (e.g., `/// <reference types="vite/client" />` in `vite-env.d.ts`) so side-effect CSS/asset imports typecheck cleanly.
- **Enforce `.tsx` vs `.ts` boundaries:** use `.tsx` strictly for files containing JSX (components and JSX tests) and `.ts` for hooks, schemas, API modules, stores, scripts, and non-JSX tests.
- **Type untrusted boundaries as `unknown`** (including `JSON.parse()` results via `const parsed: unknown = JSON.parse(raw)`) and narrow them via [Zod](zod.md) `safeParse`/`parse` before downstream code consumes them.
- **Model mutually exclusive states with discriminated unions and exhaustiveness checks** (e.g., `{ status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: User }` with a `const _exhaustive: never = state` fallback) rather than bags of optional booleans.
- **Keep types erased and immutable where helpful:** use `import type` (with `verbatimModuleSyntax` when enabled) so type-only imports never pull runtime code into client bundles, use `satisfies` to validate lookup/config maps without widening literal types, and mark collection props `readonly` (`readonly Item[]`) to catch accidental in-place mutations at compile time.
- **Inspect installed `.d.ts` files for `@deprecated` before adding or copying imports.** Check type definitions and typecheck/lint output whenever adding new symbols, and replace deprecated APIs with the installed major version's supported alternative.
- **Enable `@typescript-eslint/no-deprecated` (with type-aware linting) and `no-restricted-imports`** in ESLint, and **never disable** those rules via `eslint-disable` comments or config overrides.
- **Match installed `@types/react` major types** and avoid deprecated React type aliases: prefer `SubmitEvent`, `ChangeEvent`, `InputEvent`, `SubmitEventHandler`, `ChangeEventHandler`, `ComponentProps`, `ComponentRef`, and `RefObject` over deprecated `FormEvent`, `FormEventHandler`, `ElementRef`, and `MutableRefObject`.
- **Keep `react`, `react-dom`, `@types/react`, and `@types/react-dom` major/minor versions aligned** ([Dependency versions](../../.agents/skills/react-web-engineering/references/dependency-versions.md)).

### Don't

- **Never use `any` or `@ts-ignore`** (`@ts-expect-error` only with a brief explanatory comment when an upstream typing bug leaves no clean fix).
- **Never suppress `@typescript-eslint/no-deprecated` or `no-restricted-imports`** via inline disable comments or overrides to keep legacy imports compiling.
- **Never cast unvalidated external JSON, URL params, or `localStorage` values with `as MyType`.**
- **Never duplicate schema types by hand** when a Zod schema already owns the runtime contract (`z.infer<typeof Schema>`).
- **Never reach around barrel/feature boundaries** via deep relative internal imports when a feature exposes a public entry point ([Navigate the codebase](../../RULES.md#navigate-the-codebase)).

## Minimal patterns

### Discriminated union state and modern React 19 event/ref types

```tsx
import type { ChangeEvent, ComponentProps, RefObject, SubmitEvent } from 'react';

export type AsyncViewState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary';
};

export function SearchBar({
  inputRef,
  onSearch,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  onSearch: (query: string) => void;
}) {
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(inputRef.current?.value ?? '');
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.value === '') onSearch('');
  };

  return (
    <form onSubmit={handleSubmit}>
      <input ref={inputRef} onChange={handleChange} aria-label="Search" />
      <button type="submit">Go</button>
    </form>
  );
}

export type { ButtonProps };
```

## Verification and references

- Run `tsc --noEmit` across the project (and check solution configs such as `tsconfig.app.json` when present) after every refactor or dependency change.
- Inspect type definitions and lint output for `@deprecated` warnings when adding or updating imports.
- Skill references: [Dependency versions](../../.agents/skills/react-web-engineering/references/dependency-versions.md), [Project architecture](../../.agents/skills/react-web-engineering/references/project-architecture.md), [Navigate the codebase](../../RULES.md#navigate-the-codebase).
