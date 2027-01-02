#!/bin/sh
set -eu
rc=0
{
  node tests/loop.test.mjs
  node tests/git-policy.test.mjs
  node tests/pr-scope.test.mjs
  node scripts/check-drift.mjs
  openspec validate loop-review-fix-merge-workflows --strict
  node bin/ai-ddd.js verify --profile docs --target .
  node bin/ai-ddd.js roadmap --check --target .
} || rc=$?
echo "EXIT_CODE=$rc"
exit "$rc"
