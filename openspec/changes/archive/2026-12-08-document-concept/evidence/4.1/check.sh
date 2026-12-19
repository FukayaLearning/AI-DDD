#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

status=0

echo "== openspec validate document-concept --strict =="
openspec validate document-concept --strict
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "== node bin/ai-ddd.js glossary --check --target . =="
node bin/ai-ddd.js glossary --check --target .
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "== node bin/ai-ddd.js roadmap --check --target . =="
node bin/ai-ddd.js roadmap --check --target .
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "== npm test =="
npm test
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "EXIT_CODE=$status"
exit "$status"
