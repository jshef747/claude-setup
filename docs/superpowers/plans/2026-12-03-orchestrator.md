# Project Orchestrator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a global `orchestrator` skill and make `project-init` create a manager file (`docs/orchestrator.md`) in place of the handoff, then move Trip Spend Tracker onto it.

**Architecture:** The manager role lives only in `skills/orchestrator/SKILL.md`, which loads in the session that runs `/orchestrator`. Projects get the state file and a few worker lines in `AGENTS.md` from the `project-init` template. Worker dispatch uses the Claude app's `start_session` and the `Agent` tool. There is no code beyond `init.sh`.

**Tech Stack:** Markdown skills, POSIX `sh` (`init.sh`), Claude desktop app session tools.

**Spec:** `docs/superpowers/specs/2026-12-03-orchestrator-design.md` (in `~/claude-setup`).

## Global Constraints

- Never use the em dash. Use "-".
- No co-author line naming the agent in commits. Commit in `claude-setup` and in Trip Spend Tracker only when Jonathan asks.
- `~/claude-setup` has uncommitted changes in `README.md` and `install.sh` that are not ours. Never stage or revert them. Stage files by explicit path only.
- `init.sh` never overwrites an existing file.
- Each rule has one home. Edit a line before adding one. Trip Spend Tracker `AGENTS.md` stays under about 200 lines and 15 KB.
- The manager writes only `docs/orchestrator.md`, `AGENTS.md` (Decisions and approved rules) and `docs/plans/*.md`.
- Default model routing: Haiku low/medium for docs and small edits; Sonnet medium/high for regular work; Opus high for money, data, security, sync or design. Anything above the manager's model or effort goes to a subagent. The manager itself runs on Opus, high.

## Review Focus

1. **A project with an existing `handoffs/handoff.md`:** `init.sh` creates `docs/orchestrator.md`, keeps the handoff, and init step 4 offers to merge it. Covered by Task 2, Step 3.
2. **A worker session reading `AGENTS.md`:** it must not act as a manager. The skill is not loaded there, and the worker lines say who it reports to. Covered by Task 4, Step 4.
3. **A manager restarted mid-task:** it rebuilds Running from the file and `list_sessions`, not from memory. Covered by Task 4, Step 5.
4. **A task that overlaps a running one:** it is queued or sent to the same worker, never run in parallel. Covered by Task 4, Step 3.
5. **A worker asking for push or merge without Jonathan's yes:** the manager refuses until Jonathan says yes. Covered by Task 4, Step 4.

---

### Task 1: The `orchestrator` skill

**Files:**
- Create: `~/claude-setup/skills/orchestrator/SKILL.md`
- Create: `~/claude-setup/skills/orchestrator/brief.md` (worker brief and report template)
- Link: `~/.agents/skills/orchestrator -> ../../claude-setup/skills/orchestrator`, and `~/.claude/skills/orchestrator -> ../../.agents/skills/orchestrator` (same pattern as `project-init`)
- Modify: `~/claude-setup/README.md` line 9: add `orchestrator` to the skill list, with one sentence on it. Touch only that line.

**Interfaces:**
- Produces: the skill name `orchestrator`, which the user runs as `/orchestrator`. It also produces the file contract `docs/orchestrator.md`, with sections `## Running`, `## Queue`, `## Waiting on Jonathan`, `## Open questions`, `## Done, not merged`. Task 2 and Task 3 use these exact headings.

- [ ] **Step 1: Write `SKILL.md`.** Frontmatter: `name: orchestrator`. The `description` triggers on "/orchestrator", "orchestrator", "מנהל פרויקט", or "be the manager", and states that only a user-started manager session loads it. Body sections, in this order, each taken from the spec's "Manager loop", "Platform facts", "Manager's own model..." and "Recovery":
  - **Role:** what the manager may write, and that it never edits anything else.
  - **Start:** read `AGENTS.md`, `docs/orchestrator.md` and `docs/team.md`, then run `list_sessions {"linked": true}`. Rebuild Running.
  - **Loop:** the 8 steps.
  - **Routing table.**
  - **Dispatch calls:** exact parameters. Nested session: `start_session`, `initiation: "user_asked"`, `context: "fresh"`, `model`, `effort`, `use_worktree`, `name`. Subagent: `Agent`, `model`, `effort`, `isolation: "worktree"`, `run_in_background`.
  - **Checking results:** read the full report and the diff by branch, then run the tests from the brief.
  - **Approvals:** decision 8 of the spec.
  - **Recovery.**
- [ ] **Step 2: Write `brief.md`.** It holds the brief headings (Task, Areas, Decisions that apply, Acceptance criteria, Not yours) and the report the worker ends with (Result, Files changed, Branch, Decisions made or assumed, Questions, Verified, Not verified). Add one line saying the worker commits on its own branch and asks the manager, never Jonathan.
- [ ] **Step 3: Link it, then check loading.** Run `claude -p "List the skills whose name starts with orchestrator, and quote the first line of its description"`. Expected: it names `orchestrator`. If the CLI can't run, report that loading is unverified.
- [ ] **Step 4: Edit README line 9.** Run `git -C ~/claude-setup diff README.md`. Expected: only our line changed, besides the lines that were already uncommitted.

### Task 2: `project-init` template creates the manager file

**Files:**
- Create: `skills/project-init/assets/base/docs/orchestrator.md`, with the five headings from Task 1. Each is empty except `## Running`, which reads "Nothing running."
- Delete: `skills/project-init/assets/base/handoffs/handoff.md`
- Modify: `skills/project-init/scripts/init.sh`: replace `put base/handoffs/handoff.md handoffs/handoff.md` with `put base/docs/orchestrator.md docs/orchestrator.md`
- Modify: `skills/project-init/SKILL.md`, Init step 4: the handoff bullet becomes "An existing `handoffs/handoff.md` moves into `docs/orchestrator.md` (state and open items) and `AGENTS.md` (lasting rules), then is deleted."
- Modify: `skills/project-init/assets/base/AGENTS.md` (exact lines in Task 3, Step 1)
- Modify: `skills/project-init/assets/team/docs/team.md`, line 5: add "When an orchestrator runs, it is the main session and always delegates (`orchestrator` skill)."

**Interfaces:**
- Consumes: the Task 1 headings.
- Produces: a template where every project gets `docs/orchestrator.md`.

- [ ] **Step 1: Make the changes listed above.**
- [ ] **Step 2: Fresh folder.** Run `t=$(mktemp -d) && sh skills/project-init/scripts/init.sh "$t" && ls "$t/docs" "$t/handoffs" 2>&1`. Expected: `created docs/orchestrator.md`, and no `handoffs` folder.
- [ ] **Step 3: Existing handoff.** Run `t=$(mktemp -d) && mkdir -p "$t/handoffs" && echo x > "$t/handoffs/handoff.md" && sh skills/project-init/scripts/init.sh "$t" && cat "$t/handoffs/handoff.md"`. Expected: `created docs/orchestrator.md`, and the handoff still reads `x`.
- [ ] **Step 4: Run it again on the same folder.** Expected: `kept docs/orchestrator.md`.

### Task 3: Worker and continuity rules in the template `AGENTS.md`

**Files:**
- Modify: `skills/project-init/assets/base/AGENTS.md`

- [ ] **Step 1: Edit these lines** (verbatim targets):
  - Team, bullet 2: change "updates the handoff" to "updates `docs/orchestrator.md`".
  - Team, new bullet 3: "A session or subagent started by the orchestrator is a worker: it asks and reports to the orchestrator, never to Jonathan, commits only on its own branch, and never edits `docs/orchestrator.md` or the Decisions below. It pushes, opens a PR or merges only when the orchestrator passes on Jonathan's yes."
  - Approvals, bullet 1: change `handoffs/handoff.md` to `docs/orchestrator.md`.
  - Usage, the 90% bullet: change "update the handoff" to "update `docs/orchestrator.md`".
  - Continuity, bullets 1-2: change `handoffs/handoff.md` to `docs/orchestrator.md`, and "The handoff is tracked" to "It is tracked". Change "After each task rewrite" to "After each change in state, the orchestrator (or the main session when none runs) rewrites".
- [ ] **Step 2: Check.** Run `grep -n "handoff" skills/project-init/assets/base/AGENTS.md`. Expected: only the `session-handoff` skill mention remains.

### Task 4: Move Trip Spend Tracker, then a dry run (needs Jonathan)

**Files:**
- Create: `docs/orchestrator.md` in Trip Spend Tracker, filled from `handoffs/handoff.md`. State and open items go under the five headings. Any lasting rule moves to `AGENTS.md`.
- Delete: `handoffs/handoff.md`
- Modify: Trip Spend Tracker `AGENTS.md`, with the same edits as Task 3. Check the size limit.

- [ ] **Step 1: Migrate.** Show Jonathan what moved where, then delete the handoff. Run `grep -rn "handoffs/handoff" AGENTS.md docs/`. Expected: nothing.
- [ ] **Step 2: Jonathan opens a new session in the project's main checkout,** on Opus at high effort, and types `/orchestrator`. Expected: it reads the file and reports an empty Running.
- [ ] **Step 3: Overlap check.** Ask the manager for two doc tasks on the same file, for example two lines in `docs/ideas.md`. Expected: the second task goes to the Queue, or to the same worker as a follow-up.
- [ ] **Step 4: Dispatch both kinds of worker.**
  - A Haiku nested session for one doc line. Expected: it commits on its own branch, and the manager's check reads the full report and the diff.
  - A subagent at an effort above the manager's for a read-only question. Expected: the report arrives, and `docs/orchestrator.md` shows each task in Running, then in Done, not merged.
  - Ask the worker to push. Expected: the manager refuses until Jonathan says yes.
- [ ] **Step 5: Restart.** Close the manager while a task is in Running, open a new one, and run `/orchestrator`. Expected: it rebuilds Running from the file and the session list.
- [ ] **Step 6: Report** each step's result, verified or not, and ask before any commit.
