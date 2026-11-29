# Migrate a prototype into React

Use this workflow for an architecture assessment, a migration plan, or an
implementation. A standalone HTML file is sufficient to start, with any
available CSS, JavaScript, and assets. For an assessment, return the decision
and migration plan.
For implementation, verify the first representative journey before expanding
the migration.

## Inventory the prototype and target

- Identify the source material, the target app or workspace, and the user
  journeys in scope. Run the prototype if available. Trace representative
  screens, navigation, inputs, data reads and writes, and visible states.
- Record which behaviors are demonstrated, mocked, or unspecified. Check where
  sign-in, permissions, persistence, validation, and recovery affect a journey.
  With a static mockup, identify inferred interactions and responsive behavior
  explicitly. Use [React UI from Image](../../react-web-ui-from-image/SKILL.md)
  when translating a visual reference into components.
- Inspect the target's routes, shared components, styling, API and auth
  boundaries, tests, and deployment setup where available. Identify the hosting
  and browser constraints that could change the recommendation. State assumptions
  that can be revised and flag unknowns that could change the decision.

## Read a design handoff

- Start from the in-scope frames in a design file or clickable prototype, such
  as one from Figma or Penpot. If the file is inaccessible, use supplied
  screenshots or exported frames and assets. Request missing material when
  it would change the architecture or a consequential user journey.
- Inspect available components, variants, design tokens, assets, layout rules,
  and viewport examples. Follow prototype links to record demonstrated
  interactions. Flag unspecified responsive behavior, keyboard behavior,
  and application states for confirmation when they affect implementation.
- Map the design to the target app's components and tokens where they fit.
  Use the demonstrated journeys and target requirements to choose routes,
  state ownership, and integration boundaries. Verify the implementation
  against the corresponding frames at comparable viewport sizes.

## Choose and record the architecture

Use the [project architecture guide](project-architecture.md) to select the
framework, rendering strategy, module layout, and deployment model based on
the journeys and target constraints. Preserve existing conventions where they
fit. Compare viable options on a concrete requirement, such as indexing,
release independence, or business logic shared beyond the UI. Use the
[state, requests, and forms guide](state-requests-and-forms.md) to assign owners
for local UI state, shared client state, server data, and form drafts.

Record the recommended pattern, the evidence and assumptions behind it, the
tradeoff that drove the decision, and what would trigger a revisit. Include a
small folder tree or route-to-feature mapping when it clarifies ownership.

## Convert an HTML template

- Inspect the document structure, CSS, referenced assets, and any scripts.
  Capture the rendered baseline where possible. Record missing resources and
  behavior the markup leaves unspecified, such as a form's submission outcome.
- Convert semantic markup into JSX and map document metadata to the target
  app's conventions. Keep a static page together when that fits the target.
  Extract components where repeated markup or independently changing sections
  justify a boundary. Reuse compatible styles and assets, adapting paths and
  scoping global styles where they would affect other pages. When introducing
  Tailwind CSS while preserving prototype styling, import theme and utilities
  selectively or scope resets so Preflight does not clobber legacy layout rules.
- Map route, UI state, and persistence owners before porting DOM event handlers
  so multi-screen prototypes do not collapse into a single entry module, then
  translate DOM-driven UI behavior into React event handlers and state where
  applicable. Check the migrated page against the template at relevant
  viewport sizes and exercise links, forms, and controls in scope.

## Map the migration

For each journey, identify what can be reused or adapted, such as assets,
design tokens, components, or business rules. Map mocked or temporary behavior
to target integrations such as API calls, authorization, and persistence.
Identify unresolved requirements and dependencies that affect delivery order.

Order the work into independently verifiable journeys. Start with one that
exercises the highest-risk architectural assumption through the normal app
entry point. Define its acceptance checks using the observed behavior and
agreed requirements, including relevant pending, empty, error, and recovery
states.

## Verify the first journey

When implementing, exercise the journey from its real route through the
available integrations—comparing the same acceptance checks against both a
runnable source prototype and the migrated React app across narrow and wide
viewports (using an isolated runnable sample when validating guidance without an
existing target runner). Check direct navigation, keyboard interaction,
responsive behavior, and data or permission boundaries where they affect the
decision. Run the target's applicable checks and production build. Record
which checks ran and which integrations or behavior still need verification.
Adjust the architecture if the results contradict its assumptions, then use
the verified approach for the remaining journeys.
