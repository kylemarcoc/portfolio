# Choosing a React project architecture

Use this reference when scaffolding an app or making a change that affects
rendering, routing, deployment, or ownership across features. For changes
contained within one feature, trace its existing entry point and follow the
project's conventions where they meet the requirement.

## Recommend an architecture from a prompt

1. Extract the workflows and constraints that could change the recommendation.
   Use the project checks below when a codebase is available. State reversible
   assumptions and ask a focused question only when its answer could materially
   change the recommendation and the available context cannot resolve it.
2. Choose code organization, rendering per route where supported, and deployment
   independently. Use the decision table below and prefer the simplest combination
   that meets the requirements.
3. Output the recommended combination, the evidence and open assumptions behind
   each choice, a short folder tree (using the standard locations below or the
   project's established conventions), the tradeoff that decided it, and what
   would trigger a revisit.

### Example

> Build an internal dashboard for inventory and approvals using our existing API.
> It has to deploy to static hosting.

Use feature-based modules for the two workflows, client-side rendering to use
the existing API from the browser, and one deployable app assuming both workflows
share a release. Confirm that the API supports browser authentication and that
direct route visits work on the static host. Revisit rendering if a route later
requires request-specific HTML.

```text
src/
├── app/
│   ├── AppProviders.tsx
│   └── router.tsx
├── routes/
│   ├── InventoryPage.tsx
│   └── ApprovalsPage.tsx
├── features/
│   ├── inventory/
│   │   ├── api/inventoryApi.ts
│   │   ├── components/ProductEditor.tsx
│   │   ├── queries/inventoryQueries.ts
│   │   └── schemas/productFormSchema.ts
│   └── approvals/
│       └── components/ApprovalsList.tsx
└── shared/
    ├── api/httpClient.ts
    └── ui/ErrorBoundary.tsx
```

## Assess the project

1. Trace a representative user journey from route or entry point through its
   UI, data reads and writes, and error states. For an existing project,
   inspect the route tree, module imports, API and auth boundaries, tests,
   and how CI builds and deploys it. Identify what already works and which
   constraint or failure motivates an architectural change.
2. Identify requirements that affect the choice. Check whether routes are
   public or authenticated, need indexing or fresh data on the first load,
   or depend on browser APIs. Confirm hosting capabilities, the ownership
   of backend services, performance targets, and team boundaries where
   relevant. Separate confirmed requirements from assumptions about growth.
3. Compare viable options on the requirements that actually differentiate
   them. Consider browser work, server runtime and operations, data
   ownership, testability, and the cost of moving from the current setup.
   Use version-matched docs or a small check along the representative path
   when a consequential assumption can be verified.

## Choose rendering and module boundaries

| Project evidence                                                                         | Architecture to evaluate                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public pages need discoverable HTML and their content can be produced ahead of time      | Prerender the relevant routes. Check how content updates trigger a rebuild or revalidation.                                                                                                                                                                                                                                                                       |
| The initial response needs request-specific HTML or server-only data                     | Evaluate server rendering for those routes. Verify the deployment runtime, auth and cache isolation, and the cost of server work and hydration.                                                                                                                                                                                                                   |
| Authenticated, interaction-heavy UI with an existing API and static hosting              | Evaluate client rendering. Verify direct navigation and refresh, initial loading, and request waterfalls.                                                                                                                                                                                                                                                         |
| A small app or a single workflow                                                         | Colocate route UI, logic, and tests in the project's existing layout. Extract shared modules when consumers demonstrate a common need.                                                                                                                                                                                                                            |
| Multiple independently changing workflows                                                | Group code by route or business capability. Keep feature internals local, coordinate sibling features upward in `routes/` (or via a minimal read-only contract / FSD `entities/` when 3+ features share a read model), and expose only route-facing entry points per [React architecture guardrails](../../../../docs/guardrails/foundations/architecture.md#do). |
| Multiple teams need consistent import rules across features and shared business entities | Evaluate Feature-Sliced Design when explicit layers and slice boundaries address that coordination need.                                                                                                                                                                                                                                                          |
| Complex business rules must run independently of React or a particular API               | Evaluate ports and adapters within the affected feature so the domain can be tested and reused independently.                                                                                                                                                                                                                                                     |
| One app can release its workflows together                                               | Start with one deployable app.                                                                                                                                                                                                                                                                                                                                    |
| Multiple apps need independent builds or releases and share stable code                  | Evaluate a workspace with explicit package boundaries. Verify build, test, and release ownership before moving code.                                                                                                                                                                                                                                              |
| Teams must release parts of the same user-facing app independently                       | Evaluate microfrontends. Verify integration, shared dependencies, and rollback ownership.                                                                                                                                                                                                                                                                         |

Evaluate a supported React framework when its routing, data loading, or
rendering capabilities serve the project. A smaller setup can fit a bounded
app whose requirements and deployment are already covered. In an established
app, weigh the cost of migration and favor incremental changes when they
resolve the demonstrated problem. Rendering choices can vary by route where
the framework supports it. [Creating a React App](https://react.dev/learn/creating-a-react-app),
[Building a React app from scratch](https://react.dev/learn/build-a-react-app-from-scratch)

Enforce layer boundaries and server-only isolation per
[React architecture guardrails](../../../../docs/guardrails/foundations/architecture.md),
and assign a single owner for each kind of state via
[state, requests, and forms](state-requests-and-forms.md).
[Thinking in React](https://react.dev/learn/thinking-in-react),
[Managing State](https://react.dev/learn/managing-state)

## Standard folder locations

Use these layouts for new code where the project has no established convention.
Follow the framework's route-entry conventions and create folders when they
have files to own. In an existing app, preserve the established layout when
it satisfies the requirement.

Paths below are relative to `src/`. Angle brackets indicate a name to substitute.

| Pattern                              | Route and UI                                                                    | Requests and queries                                                                                 | Zod schemas                                                                                       | Custom hooks and stores                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Route-based                          | `app/` (providers, router), `routes/<route>/` and its `components/`             | `routes/<route>/api/`, `routes/<route>/queries/`                                                     | `routes/<route>/schemas/`                                                                         | `routes/<route>/hooks/`, `routes/<route>/stores/`                                       |
| Feature-based                        | `app/` (providers, router), `routes/` composes `features/<feature>/components/` | `features/<feature>/api/`, `features/<feature>/queries/`                                             | `features/<feature>/schemas/`                                                                     | `features/<feature>/hooks/`, `features/<feature>/stores/`                               |
| Layer-based (small or existing apps) | `pages/`, `components/<area>/`                                                  | `api/<area>/`, `queries/<area>/`                                                                     | `schemas/<area>/`                                                                                 | `hooks/<area>/`, `stores/<area>/`                                                       |
| Feature-Sliced Design                | `app/`, `pages/<page>/ui/`, with reusable UI in the owning slice's `ui/`        | `<layer>/<slice>/api/` for the owning page, feature, or entity                                       | Form schemas in the owning slice's `model/` and response schemas in its `api/schemas/`            | The owning slice's `model/` or `lib/`, or `shared/lib/<purpose>/` across slices         |
| Clean or hexagonal                   | `app/`, `routes/` composes `features/<feature>/adapters/react/components/`      | HTTP in `features/<feature>/adapters/http/`; queries in `features/<feature>/adapters/react/queries/` | Under the feature, `adapters/react/schemas/` for forms and `adapters/http/schemas/` for responses | `features/<feature>/adapters/react/hooks/`, `features/<feature>/adapters/react/stores/` |

Follow [React architecture guardrails](../../../../docs/guardrails/foundations/architecture.md)
for layer direction, shared code promotion, naming, and FSD/hexagonal/workspace
rules. Pattern-specific details:

- In hexagonal layouts, keep business rules in `domain/`, use cases in
  `application/use-cases/`, and external ports in `application/ports/` under
  the feature root (`adapters/` pointing inward).
- Name domain-scoped transport, query, and schema modules consistently
  (`inventoryApi.ts`, `inventoryQueries.ts`, `productFormSchema.ts`).
- In multi-app workspaces, place apps under `apps/<app>/` (`apps/shell/` and
  `apps/<remote>/` for microfrontends) and shared libraries under
  `packages/<package>/`, applying the chosen source layout inside each app.

## Verify and explain the decision

Verify the chosen architecture through a representative route and its normal
build or deployment entry point where available. Exercise the behavior that
drove the decision, such as direct navigation, authenticated reads, or cache
updates after a write. Use a performance trace when a performance claim
affects the choice.

Record the decision using the repository's decision record format if present,
keeping migration steps independently verifiable where practical.
