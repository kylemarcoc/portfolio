---
name: refactor-architecture
description: Refactor existing React or Next.js application source code to comply with this repository's architecture documentation. Use for explicitly requested codebase migrations, feature/module boundary changes, state/API separation, and cross-module structural refactors; not for documentation-only sync, isolated bug fixes, or routine component cleanup.
---

# Refactor Architecture

Implement **source-code changes**, not just an audit or documentation rewrite. Treat the repository's code as the current state and its maintained architecture documents as the intended standards. Preserve behavior and migrate incrementally.

## 1. Establish the implementation scope

1. Follow applicable `AGENTS.md` instructions and inspect the actual app or workspace selected by the user.
2. Read `docs/architecture.md`, `docs/feature-structure.md`, and `docs/coding-standards.md` if they exist. Consult the other guides below only when their topic is relevant to the target change.
3. Inspect relevant source files, public exports, import relationships, consumers, tests, manifests, TypeScript configuration, lint rules, and framework conventions.
4. Recheck any prior audit finding against **current source**. Never treat an audit snapshot as proof that a problem still exists.
5. Separate **implemented behavior**, **documented requirements**, **proposals**, and **documented exceptions**. If documentation is contradictory, flag it instead of choosing arbitrarily.
6. If the user identifies a specific app, feature, migration, or violation, **implement that bounded change**, rather than stopping after analysis. If only “refactor the entire repository” is requested without a meaningful scope, present a prioritized, file-backed migration plan and select the first bounded slice; do not execute a wholesale rewrite.

## 2. Route standards to the code being changed

| Concern                   | Canonical guidance             | What to change when justified                                                                             |
| ------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Layering and dependencies | `docs/architecture.md`         | App/feature/shared ownership, import direction, shared package boundaries                                 |
| Naming and TypeScript     | `docs/coding-standards.md`     | Naming, imports, types, maintainable implementation patterns                                              |
| Feature modularity        | `docs/feature-structure.md`    | Feature folders, explicit public APIs, removal of deep cross-feature imports                              |
| State ownership           | `docs/state-management.md`     | Local versus shared versus URL versus server state, pure reducer inputs                                   |
| Data access               | `docs/api-design.md`           | API clients, queries/mutations, response boundaries, cancellation and error handling                      |
| Components                | `docs/component-guidelines.md` | Composition, component ownership, hooks, accessibility, shared UI                                         |
| Performance               | `docs/performance.md`          | Only evidence-based rendering, loading, virtualization and bundle improvements                            |
| Tests                     | `docs/testing-strategy.md`     | Regression coverage and valid test placement                                                              |
| Security                  | `docs/security.md`             | Identify trust-boundary risks; require explicit security-remediation scope for sensitive behavior changes |

Do not load or copy every document into the task context by default. Read the relevant sections, and do not rewrite the guides as part of normal code refactoring.

## 3. Design a reviewable migration slice

Before editing, briefly state:

- The concrete problem with current file-level evidence.
- Why it conflicts with a specific repository standard.
- Target files/modules and affected consumers.
- The smallest behavior-preserving solution and public contracts to protect.
- Tests and repository validation scripts applicable to the change.
- Risks, notable assumptions, and out-of-scope findings.

Prefer a coherent feature or dependency-boundary slice over a broad directory reorganization. Do not create folders or abstractions unless they serve actual complexity. Keep React/Vite, Next.js, Turborepo/npm-workspace conventions, and established package boundaries intact unless changing them is explicitly part of the task.

## 4. Refactor actual application code

1. **Edit source files** in the approved or clearly bounded target app/feature; update affected imports, consumers, and exports together.
2. Align domain code with feature ownership. Keep only genuinely domain-independent primitives in `shared/` packages or directories.
3. Use explicit public module interfaces where the codebase defines them. Avoid cycles, cross-app imports, and access to another feature's private internals.
4. Keep API access, TanStack Query/RTK Query server state, Redux/Zustand client state, URL state, and local component state properly owned. Do not mirror cached API results into a store without demonstrated need. Keep reducer logic deterministic with inputs in state/actions rather than hidden mutable module variables.
5. Preserve runtime behavior, API contracts, routing, authentication, errors, loading and empty states, keyboard interaction, and accessibility. Reject incidental security-sensitive changes such as bearer-token destinations, storage transfer policy, or permission checks; handle those under an explicit security-focused task.
6. Match existing naming conventions, file layout, package-manager tooling, styling, and framework-specific routes. Do not impose generic React folders on a Next.js route tree.
7. Update tests in affected modules. Focus on behavior, regressions, boundary conditions, and integration points. Avoid broad snapshots or speculative tests.
8. Avoid mass renames, unrelated formatting, duplicate libraries, unnecessary code generators, and indiscriminate `useMemo`/`useCallback` additions.
9. Update documentation only when explicitly requested or when a changed architectural contract would otherwise leave it materially wrong; identify documentation follow-up separately by default.

## 5. Validate within repository guardrails

- Inspect the final diff and confirm that only target modules and directly affected consumers changed.
- Recheck import paths, public exports, feature boundaries, circular-dependency risk, type contracts, and new tests by inspection.
- Format changed files only (`npx --no-install prettier --write <changed-files>`).
- Discover exact scripts from `package.json` (preferring existing **Oxlint** rather than assuming ESLint) and run read-only verification checks automatically for the affected scope (`lint`, `format:check`, `test`, `typecheck`, `build`). Use `npm.cmd` and `npx.cmd` on Windows PowerShell if `.ps1` launchers are blocked.
- Never say lint, tests, typecheck, build, browser interaction, deployment, or security validation passed unless run and observed; if any check cannot run, provide the exact command and mark it unverified.
- If a dependency, contract, or safe implementation cannot be established, report the blocker without inventing a fix.
- **Approval gates**: Do not install dependencies, commit, push, deploy, rotate credentials, modify CI, or change repository settings unless explicitly requested.

## 6. Deliver a useful result

Report in this order:

1. Refactoring objective and concrete evidence.
2. Source files modified with a concise reason for each.
3. Standards satisfied and any documented exceptions preserved.
4. Behavior, API, and accessibility compatibility considerations.
5. Tests changed and checks executed versus checks still required.
6. Remaining risks or blocked work and the **next single** migration slice.

## Skill boundaries

- Use `enhance-feature` for isolated feature or component cleanup, UX/edge-state hardening, styling/accessibility polish, or internal refinements without architectural boundary effects.
- Use `create-feature` to build and wire a brand-new user-facing feature or capability in an existing app.
- Use `create-ui-component` to design, implement, test, and catalog a net-new shared UI primitive in `packages/ui` and Storybook.
- Use `create-app` to scaffold a new app workspace under `apps/` or extract/clone an existing feature into its own standalone app.
- Use **this skill** (`refactor-architecture`) when source-code ownership, feature/app layering, cross-module dependencies, or implementation conformance with `docs/` must change.
- Use `audit-performance` for evidence-based bundle, rendering, complexity, and Core Web Vitals audits or optimizations.
- Use `audit-accessibility` for WCAG 2.2, keyboard/focus, ARIA, contrast, and reduced-motion audits or remediation.
- Use `audit-security` for security audits and sensitive trust-boundary remediation.
- Use `sync-docs` for documentation-only updates.
