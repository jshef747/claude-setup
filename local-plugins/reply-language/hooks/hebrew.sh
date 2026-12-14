#!/usr/bin/env bash
# UserPromptSubmit: a prompt with Hebrew letters gets a reminder to reply in Hebrew.
# A one-line rule in AGENTS.md drowns in a long, mostly English context; this lands next to every message.
# Hebrew letters in UTF-8 are 0xD7 0x90-0xAA. Byte match in the C locale works with BSD and GNU grep, no jq or python.
if LC_ALL=C grep -q $'\xd7[\x90-\xaa]'; then
  echo "The user wrote this message in Hebrew. Write every reply to the user in Hebrew, including short status updates and questions, whatever language the rest of the context is in. Code, commands, paths, identifiers and anything persisted (commits, code comments, docs) keep their usual language."
fi
exit 0
