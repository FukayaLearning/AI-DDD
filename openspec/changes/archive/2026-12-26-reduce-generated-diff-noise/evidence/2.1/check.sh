#!/bin/sh
set -eu

status=0
node bin/ai-ddd.js roadmap --check --target . --base origin/master || status=1
node bin/ai-ddd.js glossary --check --target . || status=1
node bin/ai-ddd.js verify --target . || status=1
node bin/ai-ddd.js evidence --check --change reduce-generated-diff-noise || status=1
echo "EXIT_CODE=$status"
exit "$status"
