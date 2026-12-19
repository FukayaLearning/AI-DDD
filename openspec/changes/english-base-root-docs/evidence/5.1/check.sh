#!/bin/sh
set -u

STATUS=0
run_step() {
  echo "=== $* ==="
  "$@"
  rc=$?
  if [ "$rc" -ne 0 ]; then
    STATUS=$rc
  fi
}

run_step node bin/ai-ddd.js verify --target .
run_step node bin/ai-ddd.js glossary --check --target .
run_step node bin/ai-ddd.js roadmap --check --target .
run_step node tests/governance.test.mjs
run_step node tests/roadmap.test.mjs
run_step node tests/glossary.test.mjs
run_step node tests/evidence.test.mjs
run_step npm run verify:examples

echo "EXIT_CODE=$STATUS"
exit "$STATUS"
