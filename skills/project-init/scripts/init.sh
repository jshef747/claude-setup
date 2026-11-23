#!/bin/sh
# Usage: init.sh <target> [--release]. Creates missing files, never changes an existing one.
set -eu
[ $# -ge 1 ] && [ $# -le 2 ] || { echo "usage: init.sh <target> [--release]" >&2; exit 2; }
case "$1" in -*) echo "the target folder comes first" >&2; exit 2 ;; esac
[ $# -eq 1 ] || [ "$2" = --release ] || { echo "unknown option: $2" >&2; exit 2; }

assets=$(cd "$(dirname "$0")/../assets" && pwd)
target=$1

put() {
  to="$target/$2"
  parent=$(dirname "$2")
  # A linked folder could point outside the project.
  dir=$parent
  while [ "$dir" != . ]; do
    if [ -L "$target/$dir" ]; then echo "kept $2 (linked folder)"; return; fi
    dir=$(dirname "$dir")
  done
  if [ -e "$to" ] || [ -L "$to" ]; then echo "kept $2"; return; fi
  mkdir -p "$(dirname "$to")"
  cp "$assets/$1" "$to"
  echo "created $2"
}

put base/AGENTS.md AGENTS.md
put base/CLAUDE.md CLAUDE.md
put base/README.md README.md
put base/claude/settings.json .claude/settings.json
put base/gitignore .gitignore
put base/handoffs/handoff.md handoffs/handoff.md
put team/docs/team.md docs/team.md
for role in developer reviewer qa; do
  put "team/claude/agents/team-$role.md" ".claude/agents/team-$role.md"
done
if [ $# -eq 2 ]; then put release/docs/next-release.md docs/next-release.md; fi
