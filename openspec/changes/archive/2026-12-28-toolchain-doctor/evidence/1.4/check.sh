#!/bin/sh
set -eu
status=0
node tests/doctor.test.mjs || status=1
node bin/ai-ddd.js doctor || status=1
echo "EXIT_CODE=$status"
exit "$status"
