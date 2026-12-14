#!/usr/bin/env bash
# Run: bash local-plugins/reply-language/tests/hebrew.test.sh
H="$(dirname "$0")/../hooks/hebrew.sh"
fail=0
t() { out=$(printf '%s' "$2" | bash "$H"); got=no; [ -n "$out" ] && got=yes; if [ "$got" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1"; fail=1; fi; }
t hebrew  '{"prompt":"בוא נסיים לעשות סטאפ"}' yes
t english '{"prompt":"finish the setup"}' no
t mixed   '{"prompt":"תריץ את swift test"}' yes
t arabic  '{"prompt":"مرحبا"}' no
exit $fail
