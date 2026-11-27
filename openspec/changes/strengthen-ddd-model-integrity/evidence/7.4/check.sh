#!/bin/sh
set -u
cd "$(git rev-parse --show-toplevel)"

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

echo "EXIT_CODE=$status"
exit "$status"
