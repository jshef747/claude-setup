---
name: automic-vault
description: Use when Jonathan asks to use "Automic Vault" (or "automic valut") to get a secret for a task, on his Mac. How to call its av CLI without exposing the value.
---

# Automic Vault

When Jonathan asks to use "Automic Vault" (including "automic valut"), he means the locally installed macOS application from https://github.com/automic-vault/automic-vault. Use its supported CLI to access the requested secret for the authorized task; do not ask him to paste API keys into chat.

Local installation verified on 2026-09-26: `/Applications/Automic Vault.app`, CLI `/usr/local/bin/av`, version 4.12.2. Recheck availability and `av --help` / `av inject --help` when needed. The app also bundles `Contents/MacOS/av`.

Use `av list` to discover exact secret names only when needed; listing may require user approval. Prefer narrowly scoped delivery to the intended process: `av inject +KEY -- COMMAND` for environment injection, or `av inject --mode=fd +KEY:3 -- COMMAND` for a consumer that reads descriptor 3. Never print secret values, include them in command arguments, or save them in memory/instructions. Store a plaintext configuration copy only when authorized by the task, with owner-only permissions. Verify functionality without exposing the value.

Let Jonathan complete the vault's approval or biometric prompts. Do not bypass approval, grant persistent Direct Secret Access, or change protection settings to make a request work.

Jev secret: Jonathan authorized renaming `jev-api-key` to `JEV_API_KEY`; the rename was completed and verified in the vault UI on 2026-09-26. CLI 4.12.2 rejects secret names containing spaces or hyphens; use the verified exact name `JEV_API_KEY`. Jev's Python helper expects `TYPESAFE_API_KEY` or `~/.config/typesafe/credentials.json`. For this setup, the authorized transfer via `av inject --mode=fd +JEV_API_KEY:3` completed after human approval. The key was saved to the owner-only configuration file, and Jev successfully answered a test API question on 2026-09-26. Prefer the supported CLI for future vault operations; use the UI only when needed for an operation unavailable through that CLI. Reverify credentials when a new task needs it rather than assuming they remain valid.

References: https://github.com/automic-vault/automic-vault and its `docs/direct-secret-access.md`.
