#!/bin/sh
set -u
cd "$(git rev-parse --show-toplevel)"

echo "== node scripts/check-drift.mjs =="
node scripts/check-drift.mjs
status=$?

echo "EXIT_CODE=$status"
exit "$status"
