---
name: react-web-engineering
description: Guide React app setup, prototype-to-React migration, project-wide architecture decisions, cross-feature refactors, and stack changes with migration or compatibility risk. Routine feature edits and fixes can follow existing project conventions.
---

# React Web Engineering

Inspect the target framework, dependency versions, existing integration
points, and acceptance criteria. Choose the simplest implementation that
preserves behavior and makes ownership of state, requests, and validation clear.
Use the project's language, package manager, existing component and test
conventions, and [tech guardrails](../../../docs/guardrails/README.md)
when present.

## Choose the relevant reference

- [Prototype migration](references/prototype-migration.md) when assessing or
  migrating a runnable prototype, standalone HTML template, or design from
  Figma or a similar tool into a React app.
- [Project architecture](references/project-architecture.md) when recommending
  a React architecture from a prompt or choosing or revisiting a framework,
  rendering strategy, project layout, feature boundaries, or deployment model.
- [Dependency versions](references/dependency-versions.md) for scaffolding,
  adding dependencies, or migrating React, the framework, router, build tool,
  or another core dependency.
- [React, Hooks, and Tailwind CSS](references/react-and-tailwind.md) for
  components, effects, rendering, responsive styles, icons, and accessibility.
- [State, requests, and forms](references/state-requests-and-forms.md) for
  integrating API-backed screens and deciding when to use Zustand, TanStack
  Query, React Hook Form, and Axios.

## Deliver the change

1. Assign each value a single owner per
   [State and data ownership](../../../docs/guardrails/README.md#state-and-data-ownership)
   and the [state, requests, and forms guide](references/state-requests-and-forms.md).
2. Implement through the feature's existing entry point. Handle relevant
   loading, empty, error, submission, and recovery paths. Explain material
   tradeoffs with code, measurements, or version-matched primary sources.
3. Run checks that cover the changed behavior. For performance-sensitive paths,
   compare the affected journey under consistent conditions and report which
   checks or measurements were available.
