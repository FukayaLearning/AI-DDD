#!/bin/sh
set -u

OUT="openspec/changes/hotfix-close-issue-on-bot-merge/evidence/2.1/result.txt"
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

run_cmd node -e "const s=require('fs').readFileSync('.github/workflows/post-merge-close.yml','utf8'); if(!s.includes('gh issue close')||!s.includes('PR_STATE=')) process.exit(1); console.log('PASS: workflow contains PR_STATE check and gh issue close');"
run_cmd node bin/ai-ddd.js roadmap --check --target .
run_cmd node bin/ai-ddd.js glossary --check --target .
run_cmd node bin/ai-ddd.js verify --target .
run_cmd node tests/post-merge.test.mjs
run_cmd npm run verify:examples

echo "EXIT_CODE=$STATUS" >> "$OUT"
exit "$STATUS"
