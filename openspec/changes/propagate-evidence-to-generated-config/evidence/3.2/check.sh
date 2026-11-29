#!/bin/sh
# Task 3.2 [verify]: generated config.yaml and AGENTS.md carry the evidence convention.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1

echo "== cli.test.mjs =="
node tests/cli.test.mjs 2>&1 | tail -6
rc=$?

echo "== check-drift.mjs =="
node scripts/check-drift.mjs
rc2=$?

if [ "$rc" -ne 0 ] || [ "$rc2" -ne 0 ]; then
  echo "EXIT_CODE=1"
  exit 1
fi
echo "EXIT_CODE=0"
