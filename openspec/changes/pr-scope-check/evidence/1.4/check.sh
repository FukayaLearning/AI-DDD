#!/bin/sh
set -eu
status=0
node tests/pr-scope.test.mjs || status=1
node bin/ai-ddd.js pr-scope --base origin/master || status=1
echo "EXIT_CODE=$status"
exit "$status"
