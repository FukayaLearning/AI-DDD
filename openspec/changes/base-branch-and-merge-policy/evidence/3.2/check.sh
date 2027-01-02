#!/bin/sh
set -eu
status=0
node tests/git-policy.test.mjs || status=1
node bin/ai-ddd.js verify --target . || status=1
node bin/ai-ddd.js roadmap --check --target . || status=1
node bin/ai-ddd.js glossary --check --target . || status=1
if command -v openspec >/dev/null 2>&1; then
  openspec validate base-branch-and-merge-policy --strict || status=1
else
  npx --yes @fission-ai/openspec@1.16.1 validate base-branch-and-merge-policy --strict || status=1
fi
echo "EXIT_CODE=$status"
exit "$status"
