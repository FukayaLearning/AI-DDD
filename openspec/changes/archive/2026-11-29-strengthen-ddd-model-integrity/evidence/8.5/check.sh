#!/bin/sh
set -u
cd "$(git rev-parse --show-toplevel)"

status=0

echo "== ai-ddd evidence --check --change strengthen-ddd-model-integrity =="
node bin/ai-ddd.js evidence --check --change strengthen-ddd-model-integrity
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "== openspec validate strengthen-ddd-model-integrity --strict =="
openspec validate strengthen-ddd-model-integrity --strict
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "EXIT_CODE=$status"
exit "$status"
