# claude-setup

My Claude Code skills, plugins and global agent instructions.

```bash
gh repo clone jshef747/claude-setup ~/claude-setup && ~/claude-setup/install.sh
```

- `skills/` → `~/.claude/skills/` (agent-desktop, chrome-devtools-axi, find-skills, gh-axi, levels, llm-council, rtl-hebrew-docs)
- `local-plugins/` → `~/.claude/local-plugins/` (level-bar, he-replies; usage-bar and text-format-he-en, from the old `my-plugins` repo, are kept but not installed)
- `instructions/AGENTS.md` → `~/.codex/AGENTS.md`, shared by Claude Code through `instructions/CLAUDE.md` → `~/.claude/CLAUDE.md`. Existing files are kept.
- Plugins from GitHub marketplaces: html-plan, vibe-wise, caveman, ponytail, impeccable, hebrew-rtl, marketing-skills
- From `ai-research-skills`, only rag, prompt-engineering, agents and observability. Its other 19 plugins are available from that marketplace but not installed, to save session context.
- `rtl-hebrew-docs` has its `allowed-tools` line removed on purpose, so Python, pip, Node and npm still ask for approval.

Skills from claude.ai (`anthropic-skills:*`, council, answer-shuffler, ...) and org plugins
(engineering, data, design, finance, productivity) sync automatically when you sign in.
