#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

status=0

echo "== npm test =="
npm test
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "== npm run verify:examples =="
npm run verify:examples
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "== ai-ddd roadmap --check --base origin/master =="
node bin/ai-ddd.js roadmap --check --target . --base origin/master
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "EXIT_CODE=$status"
exit "$status"
