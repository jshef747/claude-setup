# claude-setup

My Claude Code and Cursor skills, plugins and global agent instructions.

```bash
gh repo clone jshef747/claude-setup ~/claude-setup && ~/claude-setup/install.sh
```

- `skills/` → `~/.claude/skills/` (agent-desktop, apple-design, chrome-devtools-axi, find-skills, gh-axi, graphify, levels, llm-council, orchestrator, project-init, rederive, rtl-hebrew-docs). `project-init` is my own: it sets up a project to work the way I like and grows with rules I approve. On my Mac its only copy is here, and `~/.agents/skills` links to it. `orchestrator` is my own too: `/orchestrator` makes a session the project's manager, which plans with me, keeps state in `docs/orchestrator.md` and sends every task to a worker session or subagent. Same link setup.
- `local-plugins/` → `~/.claude/local-plugins/` (level-bar, rtl-mode, plan-mirror; he-replies, usage-bar and text-format-he-en are kept but not installed)
- `instructions/AGENTS.md` → `~/.codex/AGENTS.md`, shared by Claude Code through `instructions/CLAUDE.md` → `~/.claude/CLAUDE.md`. Existing files are kept.
- Plugins from GitHub marketplaces: html-plan, vibe-wise, caveman, ponytail, impeccable, marketing-skills, superpowers, mattpocock-skills, plan-progress
- Claude Code cloud sessions (Linux) run `install.sh` from their environment's setup script, so a new skill or plugin reaches them once it is recorded here. The desktop-only parts (agent-desktop, UI mods) do nothing there.
- From `ai-research-skills`, only rag, prompt-engineering, agents and observability. Its other 19 plugins are available from that marketplace but not installed, to save session context.
- REA ([morluto/rea](https://github.com/morluto/rea)), a reverse-engineering MCP server plus the `reverse-engineer-anything` skill: `npm install --global rea-agents && rea setup --client claude_code`. Needs Node 24.22.1 or later. Update with `rea update`.
- `rtl-hebrew-docs` has its `allowed-tools` line removed on purpose, so Python, pip, Node and npm still ask for approval.

Skills from claude.ai (`anthropic-skills:*`, council, answer-shuffler, ...) and org plugins
(engineering, data, design, finance, productivity) sync automatically when you sign in.

## Cursor

With Settings → Agents → Third-Party Imports → "Include Third-Party Plugins, Skills, and Other Configs" on (the default), Cursor loads `~/.claude/skills` and the plugins Claude Code installed, so plugins need Claude Code installed first. Without it, `install.sh` still installs the skills and instructions.

- Cursor does not read the global `~/.codex/AGENTS.md` or `~/.claude/CLAUDE.md`, so `install.sh` rebuilds `~/.cursor/rules/global-instructions.mdc` (always applied) from `~/.codex/AGENTS.md` on every run. Edit `AGENTS.md`, then re-run.
- `level-bar` and `rtl-mode` use the Claude desktop app's UI plugin API (`ui.render`, `prompt.compose`), which Cursor has no equivalent for, so they only work in Claude.
- `levels` is a `/levels` command only (`disable-model-invocation`). In Cursor, ponytail's always-on rule stays in force, so a chosen ponytail level only lasts for that chat.
