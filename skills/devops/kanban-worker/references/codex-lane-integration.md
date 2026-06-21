# Codex Lane Integration for Kanban Workers

> Reference: Pattern for using Codex CLI as an isolated implementation lane within a Kanban worker run.

Hermes is always the task owner: it calls `kanban_show`, decides whether Codex is appropriate, creates an isolated workspace, starts and monitors Codex, reconciles any diff, runs verification, and writes the final handoff. Codex is an input lane only.

## When to Use

Use when ALL of:
- The Kanban task is coding, refactor, documentation, or mechanical migration with clear acceptance criteria
- A bounded diff can be evaluated by Hermes in one run
- The repo can be copied/checked out in an isolated git worktree/branch
- Hermes can run the relevant tests itself after Codex exits

Do NOT use when:
- A small direct edit is faster and safer than spawning another agent
- The task is research-only
- The change touches secrets, credentials, or production order-entry systems

## Ownership Rules

1. Hermes owns the Kanban lifecycle. Codex must never call kanban tools or messaging.
2. Hermes owns final acceptance. Treat Codex commits as untrusted patches.
3. Hermes owns test execution. Repeat required verification from Hermes.
4. Hermes owns safety. Reject lanes that change safety boundaries.
5. Hermes owns cleanup. Kill stuck processes and remove temporary worktrees.

## Worktree Pattern

```bash
TASK_ID="${HERMES_KANBAN_TASK:-t_manual}"
SAFE_TASK="$(printf '%s' "$TASK_ID" | tr -cd '[:alnum:]_-')"
BRANCH="codex/${SAFE_TASK}/$(date -u +%Y%m%d%H%M%S)"
WORKTREE="/tmp/${SAFE_TASK}-codex-lane"

git -C "$REPO" worktree add -b "$BRANCH" "$WORKTREE" "$BASE"
```

## Monitoring

```python
result = terminal(
    command="codex exec --full-auto '$(cat /tmp/codex_prompt.md)'",
    workdir=WORKTREE, background=True, pty=True, notify_on_complete=True)
# Monitor: process(action="poll", session_id=session_id)
# Kill if needed: process(action="kill", session_id=session_id)
```

## Reconciliation Checklist

- [ ] `git diff --stat` shows only expected files
- [ ] No secrets, credentials, or unrelated artifacts included
- [ ] Hermes ran canonical tests independently
- [ ] Accepted commits were applied to the Hermes-owned workspace

## kanban_complete Metadata

```json
{
  "codex_lane": {
    "used": true,
    "mode": "exec | goal | skipped",
    "worktree": "/path/to/worktree",
    "branch": "codex/t_xxx/date",
    "result": "accepted | rejected | partial | timed_out",
    "accepted_commits": ["<sha1>"],
    "rejected_reason": "...",
    "tests_run": [{"command": "...", "exit_code": 0, "owner": "hermes"}]
  }
}
```

## Pitfalls

1. Treating Codex self-report as verification — always inspect the diff and rerun tests from Hermes.
2. Running Codex in the user's dirty main checkout — always isolate in a worktree/branch.
3. Letting Codex own Kanban — Codex may summarize progress, but Hermes writes board state.
4. Using `/goal` for quick edits — prefer `codex exec` unless multi-step continuation is needed.
5. Accepting broad unrelated cleanup because tests pass — reject or cherry-pick only scoped changes.
