#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

status=0

echo "== node tests/roadmap.test.mjs =="
node tests/roadmap.test.mjs
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "== node tests/cli.test.mjs =="
node tests/cli.test.mjs
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "EXIT_CODE=$status"
exit "$status"
