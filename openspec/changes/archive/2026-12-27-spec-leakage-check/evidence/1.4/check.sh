#!/bin/sh
set -eu
status=0
node tests/leakage.test.mjs || status=1
npm run verify:examples || status=1
echo "EXIT_CODE=$status"
exit "$status"
