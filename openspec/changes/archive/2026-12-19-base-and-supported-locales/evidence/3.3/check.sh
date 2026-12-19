#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT" || exit 1

status=0

echo "== Validate ddd-driven schema =="
tmp=$(mktemp -d)
node bin/ai-ddd.js install-schema --target "$tmp" >/dev/null || status=1
(cd "$tmp" && openspec schema validate ddd-driven) || status=1
rm -rf "$tmp"

echo "== Audit schema and skill for stale localization terms =="
if grep -rnE "locale\.user|locale\.master|Master = |Master=|User=" schemas/ddd-driven skills/ddd-workflow/SKILL.md; then
  echo "stale terms found"
  status=1
fi

echo "EXIT_CODE=$status"
exit "$status"
