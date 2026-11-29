#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

status=0

echo "== openspec validate roadmap-and-issue-ids --strict =="
openspec validate roadmap-and-issue-ids --strict
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "== ai-ddd roadmap --check --target . =="
node bin/ai-ddd.js roadmap --check --target .
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "EXIT_CODE=$status"
exit "$status"
