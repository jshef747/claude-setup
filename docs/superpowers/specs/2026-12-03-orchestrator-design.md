# Project Orchestrator - design

Status: draft for Jonathan's approval (2026-12-03).

## Intent

Jonathan runs many sessions inside one project. Their work overlaps and nobody sees the whole picture, and what he tells one session the others never learn. He wants one session per project that he talks to, plans with and that remembers everything. When he says "do it", that session sends the task to a worker. He runs several such managers in parallel, one per project.

## Goals

- One conversation per project: Jonathan talks only to its manager.
- One home for project state: what runs, who works on what, what waits, what is open.
- No two workers touch the same area at once.
- A new manager session continues from the file, with nothing lost.
- The manager picks model and effort per task, both below and above its own.

## Non-goals

- No layer above the managers: nothing is shared across projects beyond what the global skill and `~/.codex/AGENTS.md` already share.
- Managing the manager's own context window. Jonathan handles that.
- A UI pane or enforcement hooks. Possible later (see Approaches, option 3).

## Anti-goals (failure even if it "works")

- The manager edits product code or tests.
- A worker talks to Jonathan directly, or a decision lives only in a worker's transcript.
- Worker output floods the manager's context.
- Workers in other projects or ordinary sessions start acting as managers.

## Decisions made with Jonathan

1. Everything goes through the manager. Workers ask the manager. The manager answers from what it knows, or asks Jonathan and passes the answer back. Workers never address Jonathan.
2. The manager always delegates, even a one-line fix. It never writes code.
3. One manager per project. Jonathan runs several, one per project.
4. A manager file holds project state, so a new manager session can continue. It replaces `handoffs/handoff.md`.
5. The manager chooses model and effort per task (for example Haiku for docs and small edits).
6. Workers are mixed: nested sessions by default, subagents when the task needs a model or effort above the manager's.
7. The manager's context size is Jonathan's business, not part of this design.
8. "Do it" covers a commit on the worker's own branch, so the manager can check the change. Push, PR and merge wait for Jonathan's yes, given to the manager. The manager then sends the yes to the worker that made the change (`SendMessage`), quoting Jonathan's words, and that worker pushes, opens the PR and merges by the project's merge rule.

## Approaches considered

1. **Global `orchestrator` skill, project-init prepares the project.** Picked. The manager role loads only in the session that invokes the skill, so workers reading `AGENTS.md` never take it on. One fix to the skill reaches every project.
2. **Everything in each project's `AGENTS.md`.** Rejected: every worker would read the manager rules, and each improvement has to be copied into every project.
3. **Skill plus an app mod (board pane, hooks that block the manager from editing code).** Deferred. Add on top of 1 only if the manager turns out to break its rules.

Worker kind:
- **Nested sessions only.** They are visible, survive the manager closing, and wake the manager when done. But they are limited to the manager's model and effort or lower. Anything higher asks Jonathan each time.
- **Subagents only.** Any model and effort. But they are invisible in the sidebar, and they die with the manager's process.
- **Mixed.** Picked by Jonathan.

## The design

### Parts

- **`orchestrator` skill**, global, in `claude-setup/skills/orchestrator/`, linked like the other skills and recorded in `claude-setup`. Jonathan opens a manager with `/orchestrator` in a session in the project's main checkout.
- **Manager file `docs/orchestrator.md`**, created by `project-init`'s `init.sh` in place of `handoffs/handoff.md`. It is tracked in git, and only the manager writes it.
- **Worker lines in the template `AGENTS.md`**: a session started by the manager reports to it and asks it, never Jonathan. It does not edit the manager file or the `Decisions` section of `AGENTS.md`.

### Platform facts this rests on (Claude desktop app, checked 2026-12-03)

- `start_session` takes `model` (same family or cheaper than the caller's; a higher one is ignored) and `effort` (at or below the caller's), only with `context: "fresh"`. `set_session_model` / `set_session_effort` can raise a running session, but the app asks Jonathan first.
- `Agent` takes any `model` and `effort`, and `isolation: "worktree"`.
- When a nested session ends a turn, the app wakes the manager with a `<side-sessions-event>` that quotes the first 400 characters of its report. When a subagent finishes, a task notification arrives with its full final report. No polling.
- `SendMessage` reaches a running session or subagent. It is how the manager answers questions and sends follow-ups.

### Manager's own model, checkout and branches (builder's calls, Jonathan may change)

- The manager runs on Opus at high effort. Anything stronger (max effort, or a newer top model) goes to a subagent.
- The manager lives in the project's main checkout and stays on `main`. It never switches branches.
- Each writing worker gets its own worktree, cut from the remote `main`. The manager reads its diff by branch name from the main checkout, because worktrees share the repository.
- `init.sh` creates `docs/orchestrator.md` for every project, because it replaces the handoff. A project with no manager uses it as its state file.
- The manager rewrites the file in its working tree after each change. It commits the file only at the end of a phase, under the handoff exception. Workers never touch it, so nothing conflicts.

### Manager file sections

- **Running:** task, worker (session name or subagent), model and effort, areas (paths or globs), branch, and the time it was started.
- **Queue:** tasks waiting, and what each waits for (an overlap, an answer, Jonathan).
- **Waiting on Jonathan:** decisions, devices, approvals.
- **Open questions** and **Done, not yet merged**.

It holds state only. Lasting rules and decisions go in `AGENTS.md`, as today. The manager rewrites the file after every change in state. It does not wait for the end of a task.

### Manager loop

1. **Talk and plan** with Jonathan. Every decision goes into `AGENTS.md` `Decisions` the moment it is made.
2. **On "do it":** split the work into tasks. For each, list the areas it touches and compare them with Running. If they overlap, queue the task, or send it as a follow-up to the session already working there.
3. **Pick a worker:**
   - Docs and small text edits: Haiku, low or medium effort.
   - Regular work: Sonnet, medium or high effort.
   - Money, data, security, sync or design: Opus, high effort.
   - If the task needs a model or effort above the manager's own: a subagent (`Agent` with `model`, `effort`, and `isolation: "worktree"` when it writes).
   - Otherwise: a nested session (`start_session`, `context: "fresh"`, `model`, `effort`, `use_worktree: true` when it writes, `false` for read-only).
4. **Brief:** the task, the areas, the decisions that apply (quoted from `AGENTS.md`), acceptance criteria, and the report format below. A fresh worker knows only the brief.
5. **Record** the task in Running before the worker starts.
6. **Answer questions** that workers send (`SendMessage`). Ask Jonathan only what only he can answer, and record the answer as a decision.
7. **Check the result.** The completion note is cut at 400 characters, so the manager reads the worker's full report and its diff on the branch, and runs the tests named in the brief. Risky work follows `docs/team.md`: plan, then reviewer.
8. **Report** to Jonathan: done, stuck, next. Merging, pushing and releasing stay on Jonathan's yes, as today.

What the manager may write: the manager file, `AGENTS.md` (`Decisions` and approved rules), and plan files in `docs/plans/`. It writes nothing else. It may read anything and run read-only commands, tests included.

### Worker report (last message)

Result, files changed, branch, decisions made or assumed, questions, verified, and not verified.

### Recovery

A new manager reads the manager file, then `list_sessions {"linked": true}`. That list only shows sessions this manager started. After a restart, the new manager instead matches sessions by the names recorded in Running. A subagent recorded in Running that no longer exists is re-dispatched from its brief, or marked lost after Jonathan is asked.

### Changes to existing rules (template and this project)

- **Continuity:** read and rewrite `docs/orchestrator.md` instead of `handoffs/handoff.md`. The approval exception, "a change to the handoff alone: commit, push and merge without asking", moves to the manager file.
- **Approvals:** a worker commits on its own branch without asking (decision 8). Push, PR, merge, release and deploy still need Jonathan's yes, given through the manager.
- **Team:** "the main session" means the manager when one runs. Rules for a manager that conflict with "Do easy work yourself" are overridden by the skill: a manager always delegates.
- **Migration of this project:** move `handoffs/handoff.md` content into `docs/orchestrator.md`, then delete the handoff.

## Left to the builder

- Exact wording of the skill and the brief template.
- How the manager reads a nested worker's full report (transcript export, a report file in the worktree, or the PR body).
- How `init.sh` handles a project that already has `handoffs/handoff.md`. It must never overwrite.
- A dry run in this project with one trivial task per worker kind, to prove dispatch, report, check and file update.
