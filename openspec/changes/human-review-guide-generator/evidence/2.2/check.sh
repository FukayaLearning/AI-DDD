#!/bin/sh
set -eu
rc=0
{
  node tests/reviews.test.mjs
  node tests/docs-links.test.mjs
  openspec validate human-review-guide-generator --strict
  node bin/ai-ddd.js verify --profile docs --target .
  node bin/ai-ddd.js roadmap --check --target .
} || rc=$?
echo "EXIT_CODE=$rc"
exit "$rc"
