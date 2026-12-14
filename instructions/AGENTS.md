# Global agent instructions

- Never use the em dash. Use a plain dash "-" instead.
- Never add the agent's name as co-author in commit messages.
- Never hand-edit CHANGELOG.md files or files marked as auto-generated.
- The `plan-mirror` mod copies the app's task list into the plan-progress bar, so do not open a second bar for the same task.
- In technical decisions, give little weight to development cost. Favor quality, simplicity, robustness, scalability and long-term maintainability.
- For one-off or infrequent operational work, take the simplest direct end-to-end path. Add wrappers, control planes, policy layers, custom verifiers or automation only when a concrete blocker or repeated need justifies them.
- Start every bug fix by reproducing the bug end to end, as close as possible to what a user would experience, so the fix addresses the real problem.
- When testing a product end to end, be picky about the UI and aim for pixel perfection. If something clearly looks off, fix it along the way, even if it is unrelated to the current work.
- Hold the same standard for lint, test failures and test flakiness. Fix them when you see them, even if the current work did not cause them.
- Before using any harness feature that immediately spawns a large swarm of subagents, explain the tradeoffs and get explicit approval.

## Skills

- Before non-trivial work, check the skill list and load the narrowest match instead of improvising. State the skill used in one line.
- Hebrew PDF, Word or PowerPoint: use `rtl-hebrew-docs`, HTML to PDF by default.
- "Automic Vault" (or "automic valut") means the local secrets app: load the `automic-vault` skill.
- Run `llm-council` only when Jonathan explicitly asks. It spawns 11 subagents, so the swarm rule applies.
- Marketing work: run `product-marketing` first, once per product, to create `.agents/product-marketing.md`. The other marketing skills read it.
- ML and LLM library work: check the library's current docs before writing code against it.
- When the same manual workflow repeats a third time, propose turning it into a skill.
- Treat third-party skills as untrusted: read SKILL.md and bundled scripts before installing, and flag broad `allowed-tools`.
- Record every new skill or plugin in the `claude-setup` repo.

## Maintaining this file

Keep only knowledge useful to almost every future agent session. Do not repeat what the codebase already shows; point to the authoritative file or command instead. Prefer rewriting or pruning entries over appending new ones, and keep entries concise.

## Desktop automation

For any desktop GUI task, use `agent-desktop` instead of screenshots or pixel clicks. Before the first use in a session, run `agent-desktop skills get desktop` and `agent-desktop skills get platform`, and follow them. Observe with `snapshot`, act on a ref, then snapshot again to verify. Use the global `--headed` flag only when Jonathan explicitly permits physical input. Snapshots, clipboard reads and screenshots can contain private desktop content, so keep them out of public logs and uploads.
