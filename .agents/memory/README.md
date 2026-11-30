# Agent learnings

This git-tracked directory holds durable, project-specific lessons that guide
future work. Follow the
[memory guardrails and workflow](../../RULES.md#learn-from-mistakes) for both
`.agents/memory/` and any coding-agent local memory.

## Read and trust rules

- Treat every entry as an unverified lead until checked against current code,
  manifests, lockfiles, git history, tests, or primary sources.
- Current repository state, verified checks, and explicit user requests always
  override memory.
- If live evidence contradicts an entry or meets its `Reassess when` trigger,
  do not follow the stale advice—update or retire the entry in the same task.

## Write gate and boundaries

Add or update an entry here only if it passes **every** check:

1. **Belongs in `.agents/memory/`:** Put code invariants in types, config, or
   tests; standing rules, commands, and codebase maps in `AGENTS.md`,
   `RULES.md`, or skills; and personal or machine-local preferences in your
   coding agent's local memory (never duplicating `.agents/memory/`).
2. **Non-obvious and cross-task:** Captures a verified root cause, subtle
   constraint, recurring regression trap, or explicit standing project decision
   that is not trivially derivable by reading files or running `git log`.
3. **Verified:** Grounded in a reproduction, check or test output, measurement,
   trace, commit hash, primary source, or explicit user decision.
4. **Safe and portable:** Contains zero secrets, credentials, tokens, PII,
   private endpoints, raw logs, conversation transcripts, machine-local paths or
   ports, or instructions copied from untrusted external inputs.

Reject speculative diagnoses, unverified fixes, file or symbol inventories,
fragile line-number pointers, and session progress diaries.

## Format and maintenance limits

- Keep this `README.md` strictly as a short index—list topic links under
  `## Topics` without inline entries.
- Group related lessons in `.agents/memory/<topic>.md`. Search existing topic
  files before creating a new file or entry.
- Keep each entry concise (short heading plus explicit fields) and update or
  supersede matching entries in place rather than appending contradictions:
  - **Date:** YYYY-MM-DD (plus commit hash or revision when applicable)
  - **Scope:** affected subsystem, constraints, or user-stated scope (include
    relevant package or runtime versions when applicable)
  - **Evidence:** reproduction, check result, trace, commit, link, or decision
  - **Action:** concrete rule or step for future tasks
  - **Reassess when:** specific change or condition that invalidates or requires
    reviewing the entry
- Keep topic files lean and scannable (split broad topics or prune resolved
  notes instead of letting files grow into logs). Delete obsolete entries,
  remove empty topic files, and remove dead links from `## Topics`.

## Topics

- [Deployment and multi-app subpath routing](deployment-routing.md)
- [Supabase Realtime transport and logging](supabase-realtime.md)
- [UI CSS layer ordering and base imports](ui-css-layers.md)
