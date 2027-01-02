#!/bin/sh
set -eu
status=0
node tests/docs-links.test.mjs || status=1
npm run verify:examples || status=1
node bin/ai-ddd.js verify --profile docs --target . || status=1
if command -v openspec >/dev/null 2>&1; then
  openspec validate pre-review-ci-completeness-gates --strict || status=1
else
  npx --yes @fission-ai/openspec@1.16.1 validate pre-review-ci-completeness-gates --strict || status=1
fi
echo "EXIT_CODE=$status"
exit "$status"
