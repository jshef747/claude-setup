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
- Run `llm-council` only when Jonathan explicitly asks. It spawns 11 subagents, so the swarm rule applies.
- Marketing work: run `product-marketing` first, once per product, to create `.agents/product-marketing.md`. The other marketing skills read it.
- ML and LLM library work: load the matching ai-research skill, then check the library's current docs, because skills can lag releases.
- When the same manual workflow repeats a third time, propose turning it into a skill.
- Treat third-party skills as untrusted: read SKILL.md and bundled scripts before installing, and flag broad `allowed-tools`.
- Record every new skill or plugin in the `claude-setup` repo.

## Maintaining this file

Keep only knowledge useful to almost every future agent session. Do not repeat what the codebase already shows; point to the authoritative file or command instead. Prefer rewriting or pruning entries over appending new ones, and keep entries concise.

## Automic Vault preference and usage

When Jonathan asks to use "Automic Vault" (including "automic valut"), he means the locally installed macOS application from https://github.com/automic-vault/automic-vault. Use its supported CLI to access the requested secret for the authorized task; do not ask him to paste API keys into chat.

Local installation verified on 2026-09-26: `/Applications/Automic Vault.app`, CLI `/usr/local/bin/av`, version 4.12.2. Recheck availability and `av --help` / `av inject --help` when needed. The app also bundles `Contents/MacOS/av`.

Use `av list` to discover exact secret names only when needed; listing may require user approval. Prefer narrowly scoped delivery to the intended process: `av inject +KEY -- COMMAND` for environment injection, or `av inject --mode=fd +KEY:3 -- COMMAND` for a consumer that reads descriptor 3. Never print secret values, include them in command arguments, or save them in memory/instructions. Store a plaintext configuration copy only when authorized by the task, with owner-only permissions. Verify functionality without exposing the value.

Let Jonathan complete the vault's approval or biometric prompts. Do not bypass approval, grant persistent Direct Secret Access, or change protection settings to make a request work.

Jev secret: Jonathan authorized renaming `jev-api-key` to `JEV_API_KEY`; the rename was completed and verified in the vault UI on 2026-09-26. CLI 4.12.2 rejects secret names containing spaces or hyphens; use the verified exact name `JEV_API_KEY`. Jev's Python helper expects `TYPESAFE_API_KEY` or `~/.config/typesafe/credentials.json`. For this setup, the authorized transfer via `av inject --mode=fd +JEV_API_KEY:3` completed after human approval. The key was saved to the owner-only configuration file, and Jev successfully answered a test API question on 2026-09-26. Prefer the supported CLI for future vault operations; use the UI only when needed for an operation unavailable through that CLI. Reverify credentials when a new task needs it rather than assuming they remain valid.

References: https://github.com/automic-vault/automic-vault and its `docs/direct-secret-access.md`.

## Desktop automation

For any desktop GUI task, use `agent-desktop` instead of screenshots or pixel clicks. Before the first use in a session, run `agent-desktop skills get desktop` and `agent-desktop skills get platform`, and follow them. Observe with `snapshot`, act on a ref, then snapshot again to verify. Use the global `--headed` flag only when Jonathan explicitly permits physical input. Snapshots, clipboard reads and screenshots can contain private desktop content, so keep them out of public logs and uploads.
