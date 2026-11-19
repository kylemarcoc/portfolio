# Feature structure

Group code by user capability. Keep its UI, hooks, business rules, data
operations, contracts, and tests in the workspace and feature that own them.
Use this guide for folder conventions and
[Architecture](architecture.md#application-layers-and-dependency-rules) for
workspace and dependency rules.

## Recommended feature structure

| Location    | Responsibility                                                                         |
| ----------- | -------------------------------------------------------------------------------------- |
| `app/`      | Bootstrap, routing, layouts, providers, app-wide store setup, and feature composition. |
| `features/` | User capabilities and the UI, rules, operations, contracts, and tests they own.        |
| `shared/`   | Optional app-local code that is independent of any feature and has a second consumer.  |

Vite composes pages in `routes/`. Next.js composes pages and mounts HTTP
adapters in `app/`. Keep translations in the owning app's locale resources.
Use `@portfolio/ui` public exports for UI shared across workspaces.

### Feature folders and naming

Start with a flat folder. Add a subdirectory when related modules become easier
to find or maintain together. A single schema, type, helper, or constant can
live beside its consumer or in a clearly named file at the feature root.

| Optional location | Use                                                                              |
| ----------------- | -------------------------------------------------------------------------------- |
| `components/`     | Feature-specific UI with distinct responsibilities.                              |
| `hooks/`          | Feature-specific React behavior and hooks that connect UI to feature operations. |
| `api/`            | Feature-specific transport and API operations.                                   |
| `types/`          | TypeScript contracts used across several modules in the feature.                 |
| `schemas/`        | Runtime validation schemas for external inputs or responses.                     |
| `utils/`          | Feature-specific helpers with a clear purpose or more than one consumer.         |
| `constants/`      | Related constants used across feature modules.                                   |
| `index.ts`        | Explicit public exports for supported consumers outside the feature.             |

Use kebab-case for feature folders and API and utility `.ts` filenames. Use
`PascalCase.tsx` for component files, `useSomething.ts` for hook files, and
PascalCase for type and interface names. The sanitiser keeps its kebab-case
feature filenames and Next.js conventions. See [Coding standards](coding-standards.md#naming).

### Boundaries and public APIs

- A feature can import its own modules and app-local shared code. Shared code
  stays independent of business features. Keep features independent of `app/`
  and `routes/` implementation details, including provider and store setup.
- Compose sibling features in the route or app layer using typed props and
  callbacks. When one feature needs an operation owned by another, call its
  public API. Keep feature dependencies one-way and acyclic. See
  [Cross-feature communication](architecture.md#imports-and-cross-feature-communication).
- Add an `index.ts` when the app or another feature needs a stable entry point.
  Use explicit named exports for public components, hooks, and types, plus any
  operation or reducer an outside consumer needs. Keep private helpers and
  internal transport details within the feature.
- Outside consumers import from the feature entry point. Inside the feature,
  import directly from sibling modules with relative paths. Keep re-exports at
  the boundary to avoid chains of barrels and circular imports.

### UI, hooks, state, and tests

- Keep feature-specific UI in the feature. Split a component when it owns
  independently changing responsibilities, such as editing a record and
  rendering its history. Compose smaller pieces through props and children.
  Promote UI to a shared layer when its behavior is feature-independent and
  reuse is concrete. See [Component guidelines](component-guidelines.md).
- Colocate hooks with the feature that owns the behavior. Put request and
  response handling in its API adapter, let hooks connect operations to React,
  and let components present the resulting state. Keep business rules with
  one owning feature and reuse its public contract when needed. Move
  domain-independent hooks to `shared/` when another feature needs them. See
  [API design](api-design.md).
- Keep local state close to its consumers. Reuse the workspace's existing
  client-state and server-state solutions when wider ownership is needed. See
  [State management](state-management.md#choosing-a-state-owner).
- Colocate `*.test.ts` and `*.test.tsx` files with the modules they exercise.
  Keep feature integration tests in the feature and tests for composed routes
  beside the route. See [Testing strategy](testing-strategy.md).

### Growing a feature

These examples show optional layouts. Start with one component and expose it
when a route needs it. The feature's component test can live alongside it.

```text
features/order-history/
├── OrderHistory.tsx
├── OrderHistory.test.tsx
└── index.ts
```

Add folders as responsibilities grow. Here the view composes a list and
filters, a hook loads orders, and an adapter owns the request.

```text
features/order-history/
├── components/
│   ├── OrderHistory.tsx
│   ├── OrderFilters.tsx
│   └── OrderList.tsx
├── hooks/useOrderHistory.ts
├── api/
│   ├── get-orders.ts
│   └── get-orders.test.ts
└── index.ts
```

A larger capability may have separate operations, runtime schemas, and
contracts shared by several modules. This example shows how it fits into a
Vite workspace that also has app-local shared code.

```text
src/
├── app/
│   ├── providers/
│   ├── router/
│   └── store/
├── routes/
├── features/
│   └── users/
│       ├── api/
│       │   ├── get-users.ts
│       │   └── create-user.ts
│       ├── components/
│       │   ├── UserTable.tsx
│       │   ├── UserForm.tsx
│       │   └── UserForm.test.tsx
│       ├── hooks/useUsers.ts
│       ├── schemas/user.schema.ts
│       ├── types/user.types.ts
│       ├── utils/format-user-name.ts
│       ├── constants/user-roles.ts
│       └── index.ts
└── shared/
    ├── components/
    ├── hooks/
    ├── lib/
    └── utils/
```

## Current repository patterns

### Vite apps

- `src/app/` owns routing, layout, providers, app styles, and i18next setup.
  Portfolio and storefront each own their English and Filipino locale files in
  `src/app/locales/`. Update both locales together when changing UI copy.
- `src/routes/` holds page components and their tests. The portfolio
  [router](../apps/portfolio/src/app/router/index.tsx) registers home,
  Tic Tac Toe, and a catch-all route. Keep inactive pages and hidden sections
  inactive during refactors.
- The portfolio's
  [Tic Tac Toe page](../apps/portfolio/src/routes/TicTacToePage/TicTacToePage.tsx)
  handles the `room` search parameter and renders the game through its
  [feature entry point](../apps/portfolio/src/features/tic-tac-toe/index.ts).
  The feature owns the game UI, rules, room state, Realtime adapter, and tests.
- The portfolio's `src/shared/` holds the page container in `components/`,
  [portfolio-data.ts](../apps/portfolio/src/shared/content/portfolio-data.ts)
  in `content/`, and language and storage helpers in `lib/`. App wiring and
  route consumers import from shared modules directly.
- Storefront's [cart feature](../apps/storefront/src/features/cart/index.ts)
  exposes its components, hooks, reducer, and utilities to the shop route.
  DummyJSON transport is in `api/` and TanStack Query hooks are in `hooks/`.
  The feature keeps `cartSlice.ts` at its root and uses existing camelCase
  filenames such as `cartApi.ts` and `cartUtils.ts`. App and route tests mock
  the adapter using its implementation path. Page composition stays in
  `src/routes/ShopPage/`.

### Next.js app

The sanitiser's [Server Component page](../apps/sanitiser/src/app/page.tsx)
composes the interactive workflow. Its public `index.ts` serves server callers
and exports UI and server operations. Browser code uses client-safe modules
and reaches server operations through Server Actions or HTTP routes. Keep
private reads and persistence on the server.

| Location                               | Responsibility                                                                               |
| -------------------------------------- | -------------------------------------------------------------------------------------------- |
| `src/app/`                             | Routes, layouts, styles, thin pages, and HTTP adapters under `api/`                          |
| `src/features/workflow/`               | Feature UI in `components/`, interactive state in `hooks/`, browser transport in `client.ts` |
| `actions.ts`, `schemas.ts`, `types.ts` | Server Actions, validation, and feature contracts at the workflow root                       |
| `queries.ts`, `service.ts`, `data.ts`  | Server-only reads, workflow operations, and persistence                                      |
| `jobs.ts` in the feature               | Analysis, export, and scheduled session cleanup                                              |
| `src/server/`                          | Supabase, token verification, Inngest, and the PDF integration                               |
| `src/lib/`                             | App-local helpers, including response helpers and the sample PDF generator                   |

Follow the [API design](api-design.md#sanitiser) for the workflow and the
[sanitiser README](../apps/sanitiser/README.md) for runtime setup. The sanitiser
is English-only.

### Shared UI

Reusable components, tests, and stories live together in
`packages/ui/src/components/`. Shared tokens, themes, and motion utilities live
in `packages/ui/src/styles/`. App-specific layout and translated strings stay
in the consuming workspace. See [Component guidelines](component-guidelines.md).

## Incremental adoption

- Keep small, route-specific behavior beside its route, as the portfolio does.
  Extract a feature when it gains an independent workflow or another route
  needs it. Move related code and tests together in focused changes, keeping
  routes, public imports, and observable behavior stable.
- Adopt the folder and naming defaults as features grow. Existing layouts such
  as the sanitiser's root-level `schemas.ts` and `types.ts` can stay while
  their responsibilities remain clear.
- Follow the portfolio's `src/shared/` convention when introducing app-local
  shared code elsewhere. If browser code outside the sanitiser workflow needs
  a public entry point, expose a client-safe one. See
  [Architecture](architecture.md#exceptions-and-incremental-adoption) for
  boundary enforcement and exceptions.
