# claude-setup

My Claude Code and Cursor skills, plugins and global agent instructions.

```bash
gh repo clone jshef747/claude-setup ~/claude-setup && ~/claude-setup/install.sh
```

- `skills/` → `~/.claude/skills/` (agent-desktop, apple-design, chrome-devtools-axi, find-skills, gh-axi, graphify, levels, llm-council, orchestrator, project-init, rederive, rtl-hebrew-docs). `project-init` is my own: it sets up a project to work the way I like and grows with rules I approve. On my Mac its only copy is here, and `~/.agents/skills` links to it. `orchestrator` is my own too: `/orchestrator` makes a session the project's manager, which plans with me, keeps state in `docs/orchestrator.md` and sends every task to a worker session or subagent. Same link setup.
- `local-plugins/` → `~/.claude/local-plugins/` (level-bar, rtl-mode, plan-mirror, reply-language; he-replies, usage-bar and text-format-he-en are kept but not installed)
- `instructions/AGENTS.md` → `~/.codex/AGENTS.md`, shared by Claude Code through `instructions/CLAUDE.md` → `~/.claude/CLAUDE.md`. Existing files are kept.
- `config/` → `~/.config/caveman/config.json` (`manual`: sessions start in normal prose, `/caveman` turns it on) and `~/.config/ponytail/config.json` (`full`). Overwritten on every run.
- Plugins from GitHub marketplaces: html-plan, vibe-wise, caveman, ponytail, impeccable, marketing-skills, superpowers, mattpocock-skills, plan-progress
- Claude Code cloud sessions (Linux) run `install.sh` from their environment's setup script, so a new skill or plugin reaches them once it is recorded here. The desktop-only parts (agent-desktop, UI mods) do nothing there.
- `mattpocock-skills` ([mattpocock/skills](https://github.com/mattpocock/skills)) from the official `claude-plugins-official` marketplace: 27 skills, most of them user-invoked only (`/grill-me`, `/to-spec`, `/tdd`, ...). Reviewed 2026-11-15 at `5863806`: no hooks, no `allowed-tools`, no MCP. Run `/setup-matt-pocock-skills` once per repo. Its `code-review`, `handoff` and `triage` share names with other skills, so call them as `mattpocock-skills:<name>`.
- From `ai-research-skills`, only rag, prompt-engineering, agents and observability. Its other 19 plugins are available from that marketplace but not installed, to save session context.
- REA ([morluto/rea](https://github.com/morluto/rea)), a reverse-engineering MCP server plus the `reverse-engineer-anything` skill: `npm install --global rea-agents && rea setup --client claude_code`. Needs Node 24.22.1 or later. Update with `rea update`.
- graphify ([Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify)), codebase to knowledge graph, `/graphify`: `brew install uv && uv tool install graphifyy && graphify install`. Installs the skill to `~/.claude/skills/graphify` and appends a `# graphify` block to `~/.claude/CLAUDE.md`. Update with `uv tool upgrade graphifyy`.
- `superpowers` ([obra/superpowers](https://github.com/obra/superpowers)) from `claude-plugins-official`. Reviewed 2026-11-24 at `22f0b46`: no `allowed-tools`, no MCP. Its SessionStart hook only injects its own `using-superpowers` skill text.
- `apple-design` ([dickwu/apple-design-skill](https://github.com/dickwu/apple-design-skill)), Apple HIG design reviewer: `git clone https://github.com/dickwu/apple-design-skill.git ~/.claude/skills/apple-design`. Reviewed 2026-11-24 at `91e1566`: no `allowed-tools`. `scripts/pull-hig.mjs` only fetches developer.apple.com and is not run by the skill. Update with `git -C ~/.claude/skills/apple-design pull`.
- `icm-architect` ([RinDig/icm-architect](https://github.com/RinDig/icm-architect)), builds ICM workspaces (folder structure as agent architecture) or a `map/` System map of an existing repo: `git clone https://github.com/RinDig/icm-architect ~/.claude/skills/icm-architect`. Reviewed 2026-12-05 at `8bc2f56`: no `allowed-tools`, no hooks, no MCP. Its `scripts/` are standard-library Python with no network, subprocess or delete; `viz.py` writes a `viz.html` that loads cytoscape and marked from jsDelivr when opened. Never run its Restructure mode on a code repo root: it shrinks `AGENTS.md` to a routing table. Update with `git -C ~/.claude/skills/icm-architect pull`.
- `i-have-adhd` ([ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd)), `/i-have-adhd` shapes replies for an ADHD reader (action first, numbered steps, no tangents) until "stop adhd mode". Reviewed 2026-12-06 at `96a92da` (0.4.1): no `allowed-tools`, no MCP. Its SessionStart hook does nothing unless `~/.claude/.i-have-adhd-always` exists (not created), and then only injects the skill text.
- `reply-language` is a plain `UserPromptSubmit` command hook, not a UI mod, so it also runs in cloud sessions and the CLI. A one-line language rule in `AGENTS.md` lost to a long English context; the hook puts the reminder next to every Hebrew message. Test: `bash local-plugins/reply-language/tests/hebrew.test.sh`.
- `rtl-hebrew-docs` has its `allowed-tools` line removed on purpose, so Python, pip, Node and npm still ask for approval.

Skills from claude.ai (`anthropic-skills:*`, council, answer-shuffler, ...) and org plugins
(engineering, data, design, finance, productivity) sync automatically when you sign in.

## Cursor

With Settings → Agents → Third-Party Imports → "Include Third-Party Plugins, Skills, and Other Configs" on (the default), Cursor loads `~/.claude/skills` and the plugins Claude Code installed, so plugins need Claude Code installed first. Without it, `install.sh` still installs the skills and instructions.

- Cursor does not read the global `~/.codex/AGENTS.md` or `~/.claude/CLAUDE.md`, so `install.sh` rebuilds `~/.cursor/rules/global-instructions.mdc` (always applied) from `~/.codex/AGENTS.md` on every run. Edit `AGENTS.md`, then re-run.
- `level-bar`, `rtl-mode` and `plan-mirror` use the Claude desktop app's UI plugin API (`ui.render`, `prompt.compose`), which Cursor has no equivalent for, so they only work in Claude.
- `levels` is a `/levels` command only (`disable-model-invocation`). In Cursor, ponytail's always-on rule stays in force, so a chosen ponytail level only lasts for that chat.
