# {{NAME}}

{{WHAT IT IS AND FOR WHOM}}

## Commands

- Run: {{RUN}}
- Test: {{TEST}}
- Build: {{BUILD}}

## Layout

{{MAIN FOLDERS, AND WHERE BUSINESS LOGIC LIVES}}

## How to work

### Team
- If `docs/team.md` exists, the main session reads it before any task that changes the product and follows it.
- A subagent follows only its role and returns questions and proposals to the main session, which alone talks to Jonathan, updates `docs/orchestrator.md` and proposes rules.
- A session or subagent started by the orchestrator is a worker: it asks and reports to the orchestrator, never to Jonathan, commits only on its own branch, and never edits `docs/orchestrator.md` or the Decisions below. It pushes, opens a PR or merges only when the orchestrator passes on Jonathan's yes.

### Approvals
- Commit, push and merge only when asked, except a change to `docs/orchestrator.md` alone: commit, push and merge it without asking. A worker the orchestrator started commits on its own branch without asking. A release or deploy needs its own yes.
- When merging is asked for: branch, PR, merge commit, then update main.
- Before proposing a manual or browser step, check for an API, CLI or MCP that does it; use it, or say it exists and what it needs.
- A step that needs Jonathan (a device, a login, a payment): finish everything else, say what is needed, then wait until they say they are there. Don't retry or poll in the background.

### Usage and models
- Spend tokens as if usage were always scarce. How work is split depends on its risk, never on the usage left.
- Do easy work yourself: a brief and a check cost more than the task. Hand off only a wide search whose output would flood the context, to a cheap read-only agent.
- Money, data, security, sync and design decisions stay on the main model.
- Read with search and excerpts before whole files, and keep tool output short.
- One writer per checkout at a time. Independent work can run in parallel, each writer in its own worktree off the remote main branch.
- Check the usage limits (`get_usage` in the Claude app) before long work, between phases and after a limit warning, never by polling. At 90%, reach a safe point, update `docs/orchestrator.md` and ask. If usage can't be read, say so.
- Saving tokens never lowers quality or skips verification and review of risky work.

### Testing
- Start with the cheapest proof that really shows the result. Check what was saved, not only what the screen showed.
- While working, run only the tests for what changed. Run the full suite once before a commit, and full builds once before a merge, only for the targets the change touches.
- Test with fake data, never against real user data.
- A timeout isn't a failure: read the result before retrying an action that could run twice.
- Before a script deletes or overwrites anything, it checks that it is in the folder it meant to be in and stops at the first failed step.
- After two failures of the same step, or 5 minutes stuck, stop, say what is stuck and offer a faster route.
- What can only be proven on the real environment or device is reported as unverified until it is.

### Product and design
- When important data is missing or unclear, ask. Never guess it and never drop it silently.
- After a UI change, send screenshots of the changed screen without being asked, in dark mode too only when colors changed. No screenshots for logic-only changes.
- Changing a stored field or a public input: check what happens to old clients and existing data first.
- Secrets never go in the repo, data files, backups or logs.

### Communication
- Talk to Jonathan in Hebrew, in short updates: done, stuck, next. When told to stop, stop and show the plan before resuming.
- Separate what was verified from what was not.

### Continuity
- Before continuing earlier work, read `docs/orchestrator.md` and compare the checkout with the remote main branch: the work may already have shipped.
- After each change in state, the orchestrator (or the main session when none runs) rewrites `docs/orchestrator.md`: current state and open items only, no session log. Lasting rules and decisions go in this file. It is tracked in git, so don't gitignore it, also when the `session-handoff` skill says to.
- If `docs/next-release.md` exists, each user-visible change adds a line there in the same PR. Only a release bumps the version, then empties the list.

### Improving these rules
- When you find something worth keeping for projects of any stack (a correction that came up twice, or one costly mistake or clear preference), ask Jonathan at the end of the step, one rule at a time, quoting the exact line. Skip what is already here or global, declined below, secret, or specific to one project or computer.
- On a yes, use the `project-init` skill's learn mode. On a no, add the line under "Declined rules".
- What is true only for this project is written in this file, outside "How to work". A rule for one folder only goes in that folder's own `AGENTS.md`, next to a `CLAUDE.md` of `@AGENTS.md`.
- Keep this file under about 200 lines and 15 KB. Before adding a line, cut one whose removal would cause no mistake. Detail about one feature goes in `docs/<feature>.md`, and this file keeps a pointer and the mistakes to avoid. History stays in git.

## Decisions

None yet.

## Declined rules

None yet.
