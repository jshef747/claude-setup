#!/usr/bin/env bash
# Installs my Claude Code skills and plugins. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")"
C="$HOME/.claude"
command -v claude >/dev/null || { echo "Install Claude Code first: https://claude.com/claude-code"; exit 1; }

mkdir -p "$C/skills" "$C/local-plugins"
cp -R skills/. "$C/skills/"
cp -R local-plugins/. "$C/local-plugins/"

add() { claude plugin marketplace add "$1" >/dev/null 2>&1 || true; }
add anthropics/claude-plugins-community
add nykooi1/vibe-wise
add JuliusBrussee/caveman
add DietrichGebert/ponytail
add pbakaus/impeccable
add hemichaeli/hebrew-rtl
add "$C/local-plugins"

for p in html-plan@claude-community vibe-wise@vibe-wise caveman@caveman ponytail@ponytail \
         impeccable@impeccable hebrew-rtl@hebrew-rtl level-bar@local-plugins he-replies@local-plugins; do
  claude plugin install "$p" --scope user || echo "!! failed: $p"
done
echo "Done. Restart Claude Code."
