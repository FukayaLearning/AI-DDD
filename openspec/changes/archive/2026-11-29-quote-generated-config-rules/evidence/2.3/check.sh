#!/bin/sh
# Task 2.3 [verify]: generated config.yaml rules are quoted and parsed as string arrays.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1

echo "== cli.test.mjs =="
node tests/cli.test.mjs 2>&1 | tail -8
rc=$?

echo "== check-drift.mjs =="
node scripts/check-drift.mjs
rc2=$?

if [ "$rc" -ne 0 ] || [ "$rc2" -ne 0 ]; then
  echo "EXIT_CODE=1"
  exit 1
fi
echo "EXIT_CODE=0"
