---
name: project-init
description: Set up a project of any stack to work the way Jonathan likes (agent instructions, working rules, agent team, orchestrator state file, optional release notes), and keep those rules improving. Use whenever Jonathan starts a new project, says "project init", "new project", "פרויקט חדש" or "תאתחל פרויקט", asks to make an existing repo follow their way of working, or approves adding a lesson to the way they work.
---

# Project init

Two modes: **init** a project, and **learn** a rule. The rules live in `assets/base/AGENTS.md`. The global `~/.codex/AGENTS.md` already applies everywhere, so the template repeats none of it.

## Init

1. Look at the target folder. Take what you can from it (name, stack, commands) and from the request. Ask only what is still unknown: what it is and for whom, and whether it will be released to users. Don't choose a stack here unless asked.
2. Run `sh <this skill's folder>/scripts/init.sh <target>`, with `--release` if it ships versions to users. It only creates missing files and lists the ones it kept.
3. Replace each `{{...}}` in the files it created. Write "Not set yet" for what is unknown, and never invent a command. Record a command only after running it or reading it in the project.
4. For each kept file, read it and show Jonathan what is missing compared with the template. Merge only on a yes, and give every rule one home:
   - `AGENTS.md` holds the project's instructions. Move the content of an existing `CLAUDE.md` there and leave it as the one line `@AGENTS.md`.
   - Where the project already says what a template rule says, keep the template's rule and only the project's specifics.
   - `docs/orchestrator.md` keeps state and open items. An existing `handoffs/handoff.md` moves into it, its lasting rules and decisions into `AGENTS.md`, then it is deleted.
   - Project memory keeps only what `AGENTS.md` and `docs/team.md` don't say. Back it up before removing anything.
   - Done when every removed line has a home, or is stale and reported as such.
5. Add no source folders, dependencies or CI: the stack's own generator does that when there is code. If the folder is not in a git repository, run `git init`. Don't commit.
6. Check loading in a fresh session: `claude -p "Name the first heading of AGENTS.md and list the team-* agents"`. If it can't run (not signed in, no CLI), say that loading is unverified.
7. Show the file tree and what is still "Not set yet".

## Learn

Jonathan said yes to a rule proposed under "Improving these rules".

1. Edit `assets/base/AGENTS.md` (or `assets/team/`, for a team rule) and the same place in the current project. Rewrite the line that covers the subject before adding a new one, so each rule has one home. If the project's `AGENTS.md` is over its size limit, propose cuts to Jonathan in the same step.
2. This skill's only copy is `~/claude-setup/skills/project-init`. The skill folders link to it, so edit it in place. Commit in `claude-setup` only when Jonathan asks.

Other existing projects don't change by themselves. Running init in one shows what it is missing.
