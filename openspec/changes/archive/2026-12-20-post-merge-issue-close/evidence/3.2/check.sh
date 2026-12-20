#!/bin/sh
set -u

OUT="openspec/changes/post-merge-issue-close/evidence/3.2/result.txt"
: > "$OUT"
STATUS=0

run_cmd() {
  echo "$ $*" >> "$OUT"
  if "$@" >> "$OUT" 2>&1; then
    echo "" >> "$OUT"
  else
    RC=$?
    echo "FAILED (exit $RC)" >> "$OUT"
    echo "" >> "$OUT"
    STATUS=1
  fi
}

run_cmd node bin/ai-ddd.js roadmap --check --target .
run_cmd node bin/ai-ddd.js glossary --check --target .
run_cmd node bin/ai-ddd.js verify --target .
run_cmd node tests/post-merge.test.mjs
run_cmd npm test
run_cmd npm run verify:examples

echo "EXIT_CODE=$STATUS" >> "$OUT"
exit "$STATUS"
