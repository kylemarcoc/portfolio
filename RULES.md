# Engineering rules

## Validate decisions

- Understand the requested outcome, then check proposed approaches against the
  code, tests, project constraints, and primary sources for the installed
  versions. Distinguish observed facts from assumptions.
- When a proposal has a concrete drawback, explain the consequence and
  recommend an approach that meets the same goal. Cite the relevant code,
  documentation, reproduction, or measurements. Respect a developer's informed
  choice when more than one approach fits.
- When challenged or corrected, recheck the evidence. If it disproves your
  earlier claim, acknowledge the correction, update the work, and rerun affected
  checks. If evidence is incomplete, state what you verified and what remains
  uncertain.

## Navigate the codebase

- Inspect top-level docs, manifests, configs, and entry points (`README.md`,
  `package.json`, `tsconfig.json`, routing, and workspace or build config)
  before broad searches so path aliases, package boundaries, and generated or
  ignored directories are clear upfront.
- Use built-in file and text search—and LSP or IDE code-intelligence tools when
  available—anchored on stable tokens such as routes, error codes, type names,
  or exact import paths rather than generic names like `index` or `utils`.
- Follow indirection explicitly. When a symbol crosses a barrel re-export, path
  alias, or package boundary, search for the public export path and symbol name,
  and check convention-based or dynamic entry points (routing, config, fixtures)
  when static imports leave a gap.
- Use compiler or typechecker diagnostics (such as `tsc --noEmit`) and focused
  tests to confirm the full blast radius of signature, export, or type changes
  instead of relying on manual text search alone.

## Maintain quality

- Keep changes focused and preserve unrelated edits. Favor existing patterns
  that satisfy the requirement and keep state, effects, and subscriptions close
  to where they are needed.
- Fix the underlying cause with the simplest change that preserves the
  supported behavior. Prefer removing redundant work or reusing an existing
  path before adding abstractions, state, dependencies, or caching. Judge the
  size of a fix by the behavior and complexity it changes. Do not create
  unsolicited summary docs, demo files, or speculative scaffolding outside the
  task.
- Keep control flow shallow and readable with guard clauses or early returns,
  avoid hidden side effects or boolean-flag sprawl in shared helpers, and
  remove dead or commented-out code instead of leaving it behind. Reserve
  comments for non-obvious invariants, tradeoffs, or workarounds—not restating
  what the code already says.
- Surface failures explicitly rather than swallowing them in empty `catch`
  blocks or hiding parse, I/O, or validation errors behind silent fallbacks;
  preserve underlying causes for diagnostics without exposing secrets or
  internal details across trust boundaries.
- Keep UI elements, motion, and copy purposeful. Fit the project's design system
  and domain tone so each element serves hierarchy, feedback, or clarity, and
  avoid generic filler copy or invented placeholder data.
- Preserve accessibility and responsive behavior. Exercise keyboard
  interaction, focus, error and pending states, and reduced motion when the
  change affects them.
- When performance is a goal or the change plausibly affects a critical path,
  establish a baseline and compare the same journey after the change. Follow the
  [skill selection guidance](AGENTS.md#working-guidance) when choosing how to
  investigate. Keep the result qualified when the measurements are unavailable
  or within normal run-to-run variation.
- Summarize what changed and any relevant scope limits or remaining risks.
- When a substantive change, investigation, or review reveals a high-value next
  engineering step—such as an untested edge case, a verification gap, a targeted
  cleanup, or a relevant skill or guardrail to apply next—include one brief,
  concrete recommendation grounded in what you observed. Skip recommendations on
  simple questions, clarifications, or routine turns where no meaningful
  follow-up applies.

## Verify behavior

- Select tests for each request based on its acceptance criteria, affected
  behavior, and credible risks. Start with the smallest set that provides
  adequate confidence. Expand coverage when shared behavior, release scope,
  findings from focused checks, or project-specific requirements warrant it.
  Use the [testing catalog](#testing-catalog) to choose relevant checks.
- For behavior changes, verify the expected success path and the boundaries or
  failures most likely to matter. Add focused automated coverage when existing
  checks leave a meaningful risk untested.
- For bug fixes, reproduce the failure before editing when feasible. Run the
  same regression check after the fix and verify the nearby behavior it could
  affect.
- Use UI checks for visible behavior, end-to-end tests for critical journeys
  across app boundaries, and stress tests when peak concurrency, volume, or
  resource limits are part of the risk or acceptance criteria. Follow the
  project's verification tooling.
- Run the focused checks first, then the applicable lint, type, broader test,
  and build checks. Report failures, flaky passes, and checks you could not run.

### Testing catalog

| Area                        | Testing types                                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| Code and components         | Unit, component, property-based                                                                       |
| Integration and system      | Integration, contract, system, end-to-end                                                             |
| Release and change          | Smoke, sanity, confirmation, regression, user acceptance (UAT)                                        |
| UI and usability            | Visual regression, responsive, cross-browser, cross-device, accessibility, usability, localization    |
| Performance and capacity    | Performance, load, stress, spike, soak, volume, scalability                                           |
| Reliability and recovery    | Error-path, concurrency, resilience, failover, recovery and restore                                   |
| Security and privacy        | Security, authentication, authorization, input validation, dependency vulnerability scanning, privacy |
| Data and deployment         | Data integrity, migration, configuration, deployment, rollback                                        |
| Exploratory and specialized | Exploratory, boundary-value, fuzz, mutation                                                           |

## Learn from mistakes

Apply the [project learnings index](.agents/memory/README.md) rules across
both `.agents/memory/` and any coding-agent local or auto-memory:

1. Before choosing an approach, consult `.agents/memory/README.md` (and any
   relevant local agent memory) per
   [Read and trust rules](.agents/memory/README.md#read-and-trust-rules).
2. When live evidence conflicts or `Reassess when` fires, reconcile the stale
   entry per [Read and trust rules](.agents/memory/README.md#read-and-trust-rules).
3. Before closing, put durable fixes in code, tests, or canonical docs first,
   then record remaining lessons only if they pass the
   [Write gate and boundaries](.agents/memory/README.md#write-gate-and-boundaries)
   (skipping the write when nothing durable emerged).
