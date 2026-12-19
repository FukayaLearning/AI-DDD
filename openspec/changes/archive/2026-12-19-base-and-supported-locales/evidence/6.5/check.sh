#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT" || exit 1

status=0

echo "== Run governance tests =="
node tests/governance.test.mjs || status=$?

echo "EXIT_CODE=$status"
exit "$status"
