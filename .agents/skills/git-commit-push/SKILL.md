---
name: git-commit-push
description: Stage, commit, and push only the current task's changes, and create a pull request when requested.
---

# Git Commit, Push, and Pull Request

Follow the workflow through the outcome the user requests. Identify the current
task's changes from the conversation and working tree. Review the branch,
status, staged and unstaged diffs, and relevant untracked files. Use any
recorded starting state to distinguish task edits from pre-existing work.

For a pull request, resolve the target repository and base branch from the
request, repository conventions, or the host's default branch. Use a task
branch for the head. If the current branch is the base, create the task branch
before committing.

Stage specific task paths when their entire changes belong to the task. Use
selective staging for files with mixed edits. Review the exact diff that will be
committed, verify that no secrets, credentials, `.env` files, or unintended
temporary artifacts are staged, and follow the repo's commit conventions and
hooks (never pass `--no-verify` unless the user explicitly asks).

If unrelated changes are already staged, preserve them. A path-limited commit
with `git commit --only -- <paths>` is suitable when the full working-tree diff
for each named path belongs to the task. Stage any new task files first so Git
knows their paths. For mixed files, use a verified task-only index for the
commit. If the task edits cannot be isolated while preserving unrelated staged
and unstaged work, stop and identify the overlap.

Confirm the actual commit matches the reviewed changes. Before pushing, resolve
the destination from the user's request, the pull request's intended head
repository and branch, or the local branch's upstream. Verify outgoing commits
against the current remote branch, or the intended base for a new remote
branch. For a pull request, also verify the head's commits and diff against the
current base. Stop if the destination is ambiguous or unrelated work would be
published. Push the verified commit with an explicit refspec and
`--no-follow-tags` (never force-push with `--force` or `--force-with-lease`
unless the user explicitly requests it). Confirm the remote received the commit.
If the push fails, report the local commit and the blocker.

## Create the pull request

Use the repository host's tool. Reuse an open pull request for the same head
and base, including their repositories. For a new request, use the repo's
template if available and summarize the task changes and checks actually run.
Pass the head and base explicitly. Use structured fields or a body file when
the host tool supports them to preserve multiline text. Honor any requested
draft status.
Before retrying a failed creation, check whether the request already exists.

Report the commit hash and branch, and include the pull request URL when
available. If creation fails, report the pushed branch and the blocker.
