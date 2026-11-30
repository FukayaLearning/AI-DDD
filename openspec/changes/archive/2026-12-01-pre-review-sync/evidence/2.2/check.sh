#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

status=0
WORKFLOW="$ROOT/.github/workflows/pr-check.yml"

for needle in \
  "git fetch origin" \
  "roadmap --check --target . --base" \
  "roadmap --write" \
  "git diff --exit-code" \
  "npm test" \
  "npm run verify:examples"; do
  if ! grep -qF "$needle" "$WORKFLOW"; then
    echo "Missing workflow step: $needle"
    status=1
  fi
done

echo "== ai-ddd roadmap --check --base origin/master =="
node bin/ai-ddd.js roadmap --check --target . --base origin/master
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "EXIT_CODE=$status"
exit "$status"
