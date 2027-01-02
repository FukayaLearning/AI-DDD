#!/bin/sh
set -eu
rc=0
{
  node tests/provisional.test.mjs
  node tests/leakage.test.mjs
  node tests/loop.test.mjs
  node scripts/check-drift.mjs
  openspec validate provisional-external-specifications --strict
  node bin/ai-ddd.js verify --profile docs --target .
  node bin/ai-ddd.js roadmap --check --target .
} || rc=$?
echo "EXIT_CODE=$rc"
exit "$rc"
