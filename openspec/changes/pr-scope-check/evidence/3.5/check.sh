#!/bin/sh
set -eu
status=0
node tests/pr-scope.test.mjs || status=1
node tests/governance.test.mjs || status=1
node tests/roadmap.test.mjs || status=1
node tests/glossary.test.mjs || status=1
node tests/evidence.test.mjs || status=1
node tests/post-merge.test.mjs || status=1
node tests/leakage.test.mjs || status=1
node tests/doctor.test.mjs || status=1
node bin/ai-ddd.js pr-scope --target . --base origin/master || status=1
node bin/ai-ddd.js roadmap --check --target . --base origin/master || status=1
node bin/ai-ddd.js glossary --check --target . || status=1
node bin/ai-ddd.js verify --target . || status=1
node bin/ai-ddd.js evidence --check --change pr-scope-check || status=1
npm run verify:examples || status=1
echo "EXIT_CODE=$status"
exit "$status"
