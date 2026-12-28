#!/bin/sh
set -eu
status=0
if command -v openspec >/dev/null 2>&1; then
  openspec validate pr-scope-check --type change --strict || status=1
  openspec validate pr-scope-check --type spec --strict || status=1
  openspec validate pre-review-sync --type spec --strict || status=1
  openspec validate --specs || status=1
else
  npx --yes @fission-ai/openspec@1.16.1 validate pr-scope-check --type change --strict || status=1
  npx --yes @fission-ai/openspec@1.16.1 validate pr-scope-check --type spec --strict || status=1
  npx --yes @fission-ai/openspec@1.16.1 validate pre-review-sync --type spec --strict || status=1
  npx --yes @fission-ai/openspec@1.16.1 validate --specs || status=1
fi
node bin/ai-ddd.js verify --target . || status=1
node bin/ai-ddd.js pr-scope --target . --base origin/master || status=1
node bin/ai-ddd.js roadmap --check --target . --base origin/master || status=1
node bin/ai-ddd.js glossary --check --target . || status=1
node bin/ai-ddd.js evidence --check --change pr-scope-check || status=1
echo "EXIT_CODE=$status"
exit "$status"
