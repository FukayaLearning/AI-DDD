#!/bin/sh
set -u
cd "$(git rev-parse --show-toplevel)"

node tests/evidence.test.mjs
status=$?

echo "EXIT_CODE=$status"
exit "$status"
