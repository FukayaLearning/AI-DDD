#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT" || exit 1

if [ -z "${PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH:-}" ] && [ ! -d "$HOME/.cache/ms-playwright" ] && [ -x "/opt/ms-playwright/chromium-1255/chrome-linux64/chrome" ]; then
  export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/opt/ms-playwright/chromium-1255/chrome-linux64/chrome"
fi

status=0

echo "== npm test =="
npm test || status=$?

echo "== verify:examples =="
npm run verify:examples || status=$?

for l in typescript python go rust; do
  echo "== examples/$l run-all =="
  (cd "examples/$l" && bash scripts/run-all.sh) || status=$?
done

echo "== roadmap =="
node bin/ai-ddd.js roadmap --check --target . --base origin/master || status=$?

echo "== glossary =="
node bin/ai-ddd.js glossary --check --target . || status=$?

echo "== openspec validate =="
openspec validate base-and-supported-locales --strict || status=$?

echo "EXIT_CODE=$status"
exit "$status"
