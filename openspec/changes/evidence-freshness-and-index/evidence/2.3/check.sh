#!/bin/sh
set -eu
rc=0
{
  node tests/evidence.test.mjs
  openspec validate evidence-freshness-and-index --strict
  node bin/ai-ddd.js evidence --check --target .
  node bin/ai-ddd.js verify --profile docs --target .
  node bin/ai-ddd.js roadmap --check --target .
} || rc=$?
echo "EXIT_CODE=$rc"
exit "$rc"
