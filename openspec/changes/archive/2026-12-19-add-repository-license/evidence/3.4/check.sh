#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT" || exit 1

status=0

echo "== node bin/ai-ddd.js roadmap --check --target . =="
node bin/ai-ddd.js roadmap --check --target .
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "== Verify ISS-0030-CHORE.md front-matter and parameters =="
ISSUE_FILE="docs/issues/ISS-0030-CHORE.md"
if ! grep -Fxq "status: proposed" "$ISSUE_FILE"; then
  echo "FAIL: missing 'status: proposed' in $ISSUE_FILE"
  status=1
fi
if ! grep -Fxq "change: add-repository-license" "$ISSUE_FILE"; then
  echo "FAIL: missing 'change: add-repository-license' in $ISSUE_FILE"
  status=1
fi
if ! grep -Fxq "## パラメーター" "$ISSUE_FILE"; then
  echo "FAIL: missing '## パラメーター' heading in $ISSUE_FILE"
  status=1
fi
if grep -q "^## 未決" "$ISSUE_FILE"; then
  echo "FAIL: legacy '## 未決' heading still present in $ISSUE_FILE"
  status=1
fi
checked_count=$(grep -Ec '^\* \[x\] [1-4]\.' "$ISSUE_FILE" || true)
echo "Checked parameter count: $checked_count"
if [ "$checked_count" -ne 4 ]; then
  echo "FAIL: expected 4 checked parameters, got $checked_count"
  status=1
fi

echo "== Verify roadmap rows reference add-repository-license / proposed =="
for rf in docs/roadmap.md docs/roadmap.ja.md; do
  if ! grep -Fq "ISS-0030-CHORE" "$rf" || ! grep -F "ISS-0030-CHORE" "$rf" | grep -Fq "add-repository-license" || ! grep -F "ISS-0030-CHORE" "$rf" | grep -Fq "proposed"; then
    echo "FAIL: $rf missing proposed add-repository-license row for ISS-0030-CHORE"
    status=1
  else
    grep -F "ISS-0030-CHORE" "$rf"
  fi
done

echo "EXIT_CODE=$status"
exit "$status"
