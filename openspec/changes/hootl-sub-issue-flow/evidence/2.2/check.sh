#!/bin/sh
set -eu
rc=0
{
  node tests/roadmap.test.mjs
  node tests/loop.test.mjs
  node scripts/check-drift.mjs
  openspec validate hootl-sub-issue-flow --strict
  node bin/ai-ddd.js verify --profile docs --target .
  node bin/ai-ddd.js roadmap --check --target .
} || rc=$?
echo "EXIT_CODE=$rc"
exit "$rc"
