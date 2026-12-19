#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT" || exit 1

if [ -z "${PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH:-}" ]; then
  pw_base="${PLAYWRIGHT_BROWSERS_PATH:-$HOME/.cache/ms-playwright}"
  for cand in \
    "$pw_base"/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell \
    "$pw_base"/chromium-*/chrome-linux64/chrome; do
    if [ -x "$cand" ]; then
      PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="$cand"
      export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      break
    fi
  done
fi

status=0

run_check() {
  label="$1"
  shift
  echo "== $label =="
  "$@"
  rc=$?
  if [ "$rc" -ne 0 ]; then
    echo "FAIL ($rc): $label"
    status=$rc
  fi
}

run_check "openspec validate add-repository-license --strict" openspec validate add-repository-license --strict
run_check "node bin/ai-ddd.js roadmap --check --target . --base origin/master" node bin/ai-ddd.js roadmap --check --target . --base origin/master
run_check "node bin/ai-ddd.js glossary --check --target ." node bin/ai-ddd.js glossary --check --target .
run_check "npm run verify:examples" npm run verify:examples
run_check "npm test" npm test
run_check "node bin/ai-ddd.js evidence --check --change add-repository-license" node bin/ai-ddd.js evidence --check --change add-repository-license

echo "EXIT_CODE=$status"
exit "$status"
