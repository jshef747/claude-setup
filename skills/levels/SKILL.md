---
name: levels
description: >
  Selector for caveman (terse voice) and ponytail (lazy-minimal code) levels.
  Use for /levels, "set levels", "change caveman/ponytail level". Optional
  args: "<caveman> <ponytail>", e.g. "ultra lite" or "off full".
argument-hint: "[caveman: off|normal|ultra|wenyan] [ponytail: off|lite|full|ultra]"
disable-model-invocation: true
---

# Levels

Pick the level of each mode, then apply both.

## Steps

1. If the args already name both levels, skip to step 3. Otherwise call the
   multiple-choice question tool (AskUserQuestion in Claude Code, AskQuestion in
   Cursor) once with two questions (single-select, header = tool name):

   - **Caveman** (how tersely I talk): `off` · `normal` (terse, fluff gone) · `ultra` (max compression) · `wenyan` (Classical Chinese)
   - **Ponytail** (how lazy/minimal my code is): `off` · `lite` (build it, mention lazier option) · `full` (ladder enforced, default) · `ultra` (YAGNI extremist)

   AskUserQuestion allows 4 options per question: use exactly those.

2. Map answers to what to run.

3. Apply:
   - Caveman `normal` → load skill `caveman`; `ultra` → skill `ultracave`; `wenyan` → skill `megacave`; `off` → stop caveman voice.
   - Ponytail `lite|full|ultra` → load skill `ponytail` with that level as args; `off` → stop ponytail.
   - Follow each skill's rules from the next response on. Each tool is independent: changing one leaves the other as-is unless named.
   - In Cursor, ponytail's always-on rule (`.cursor/rules/ponytail.mdc` in its plugin) stays in force, so the chosen level only holds for this chat.

4. Confirm in one line, e.g. `Caveman: ultra · Ponytail: lite`.
