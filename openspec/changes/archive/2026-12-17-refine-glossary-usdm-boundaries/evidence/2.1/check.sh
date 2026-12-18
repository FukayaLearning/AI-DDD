#!/bin/sh
set -u

export NO_PROXY="${NO_PROXY:-127.0.0.1,localhost}"
export no_proxy="${no_proxy:-127.0.0.1,localhost}"
STATUS=0

echo "=== ai-ddd glossary --check ==="
node bin/ai-ddd.js glossary --check --target . || STATUS=$?

if [ "$STATUS" -eq 0 ]; then
  echo "=== npm test ==="
  npm test || STATUS=$?
fi

echo "EXIT_CODE=$STATUS"
exit "$STATUS"
