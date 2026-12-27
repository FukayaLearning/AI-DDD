#!/bin/sh
set -eu
status=0
node tests/roadmap.test.mjs || status=1
echo "EXIT_CODE=$status"
exit "$status"
