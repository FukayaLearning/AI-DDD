#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT" || exit 1

if [ -z "${PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH:-}" ] && [ ! -d "$HOME/.cache/ms-playwright" ] && [ -x "/opt/ms-playwright/chromium-1255/chrome-linux64/chrome" ]; then
  export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/opt/ms-playwright/chromium-1255/chrome-linux64/chrome"
fi

status=0

echo "== Run CLI tests =="
node tests/cli.test.mjs || status=$?

echo "EXIT_CODE=$status"
exit "$status"
