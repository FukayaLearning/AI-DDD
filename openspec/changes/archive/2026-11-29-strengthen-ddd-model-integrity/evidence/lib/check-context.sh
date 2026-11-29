#!/bin/sh
set -u

LANG="$1"
ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

EX="examples/$LANG"
if [ -d "$EX/src" ]; then
  SRC="$EX/src"
else
  SRC="$EX/internal"
fi
ARCHIVE=$(find "$EX/openspec/changes/archive" -maxdepth 1 -type d -name '*-add-order-management' | sort | tail -1)
status=0

fail() {
  echo "FAIL: $*"
  status=1
}

echo "== ai-ddd verify --target $EX =="
node bin/ai-ddd.js verify --target "$EX" || fail "verify failed"

echo "== ai-ddd trace --target $EX --check =="
node bin/ai-ddd.js trace --target "$EX" --check || fail "trace --check failed"

echo "== archive structure ($ARCHIVE) =="
for f in \
  proposal.md \
  design.md \
  tasks.md \
  test-plan.md \
  specs/ordering/order-management/spec.md \
  i18n/ja/proposal.md \
  i18n/ja/design.md \
  i18n/ja/tasks.md \
  i18n/ja/test-plan.md \
  i18n/ja/specs/ordering/order-management/spec.md; do
  if [ -f "$ARCHIVE/$f" ]; then
    echo "OK: $f"
  else
    fail "missing $f"
  fi
done

echo "== REQ/SCN IDs =="
if grep -qE 'REQ-ORD-[0-9]{3}' "$ARCHIVE/specs/ordering/order-management/spec.md"; then
  echo "OK: REQ IDs present"
else
  fail "missing REQ IDs"
fi
if grep -qE 'SCN-ORD-[0-9]{3}-[0-9]{2}' "$ARCHIVE/specs/ordering/order-management/spec.md"; then
  echo "OK: SCN IDs present"
else
  fail "missing SCN IDs"
fi

echo "== spec implementation leakage =="
LEAK=$(grep -nE '(^|[^A-Za-z])(class|function|interface|SQL|HTTP|Result<|DomainError|InfrastructureError|Repository|framework)([^A-Za-z]|$)' "$ARCHIVE/specs/ordering/order-management/spec.md" || true)
if [ -n "$LEAK" ]; then
  echo "$LEAK"
  fail "spec.md contains implementation leakage"
else
  echo "OK: no implementation leakage in spec.md"
fi

echo "== ubiquitous language terms =="
UL="$EX/docs/domain/ubiquitous-language.md"
for term in Order OrderLine OrderId CustomerId ProductId Money Quantity; do
  if grep -q "$term" "$UL"; then
    echo "OK: $term in UL"
  else
    fail "$term missing from UL"
  fi
  if grep -Rq "$term" "$SRC"; then
    echo "OK: $term in source"
  else
    fail "$term missing from source"
  fi
done

echo "EXIT_CODE=$status"
exit "$status"
