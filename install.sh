#!/usr/bin/env bash
# Installs my skills, plugins and global instructions for Claude Code and Cursor. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")"
C="$HOME/.claude"

# Cursor also loads skills from ~/.claude/skills and imports plugins installed by Claude Code.
mkdir -p "$C/skills" "$C/local-plugins"
# A skill that is already a link (on the Mac, into this repo) is live: copying onto it fails.
for d in skills/*/; do
  n=$(basename "$d"); [ -L "$C/skills/$n" ] || cp -R "${d%/}" "$C/skills/"
done
cp -R local-plugins/. "$C/local-plugins/"

# Keep local edits: instructions are only copied to a machine that has none.
keep() { [ -e "$2" ] && echo "kept existing $2" || cp "$1" "$2"; }
mkdir -p "$HOME/.codex"
keep instructions/AGENTS.md "$HOME/.codex/AGENTS.md"
keep instructions/CLAUDE.md "$C/CLAUDE.md"

# Default levels: caveman off until /caveman, ponytail full.
mkdir -p "$HOME/.config/caveman" "$HOME/.config/ponytail"
cp config/caveman.json "$HOME/.config/caveman/config.json"
cp config/ponytail.json "$HOME/.config/ponytail/config.json"

# Cursor ignores the global AGENTS.md, so it gets an always-applied user rule rebuilt from it on every run.
mkdir -p "$HOME/.cursor/rules"
{
  printf -- '---\ndescription: Global agent instructions. Generated from ~/.codex/AGENTS.md by claude-setup/install.sh - edit that file and re-run.\nalwaysApply: true\n---\n\n'
  cat "$HOME/.codex/AGENTS.md"
} > "$HOME/.cursor/rules/global-instructions.mdc"

# The agent-desktop skill needs its CLI (desktop only, so not on Linux cloud sessions).
if [ "$(uname)" = Darwin ]; then npm install -g --allow-scripts=agent-desktop agent-desktop || echo "!! failed: agent-desktop"; fi

command -v claude >/dev/null || {
  echo "Claude Code not found, so plugins were skipped. Install it (https://claude.com/claude-code) and re-run; Cursor imports them from there."
  exit 0
}

add() { claude plugin marketplace add "$1" >/dev/null 2>&1 || true; }
add anthropics/claude-plugins-official
add anthropics/claude-plugins-community
add zycck/claude-mods
add JuliusBrussee/caveman
add DietrichGebert/ponytail
add pbakaus/impeccable
add coreyhaines31/marketingskills
add ayghri/i-have-adhd
add "$C/local-plugins"

# Removed from the setup: uninstalled so every machine ends up with the same set.
for p in superpowers@claude-plugins-official vibe-wise@vibe-wise rag@ai-research-skills \
         prompt-engineering@ai-research-skills agents@ai-research-skills observability@ai-research-skills; do
  claude plugin uninstall "$p" --scope user >/dev/null 2>&1 || true
done
for m in vibe-wise ai-research-skills; do claude plugin marketplace remove "$m" >/dev/null 2>&1 || true; done

for p in html-plan@claude-community caveman@caveman ponytail@ponytail \
         impeccable@impeccable level-bar@local-plugins rtl-mode@local-plugins \
         marketing-skills@marketingskills mattpocock-skills@claude-plugins-official \
         plan-progress@zycck-mods plan-mirror@local-plugins reply-language@local-plugins \
         i-have-adhd@i-have-adhd; do
  claude plugin install "$p" --scope user || echo "!! failed: $p"
done
echo "Done. Restart Claude Code and Cursor."
