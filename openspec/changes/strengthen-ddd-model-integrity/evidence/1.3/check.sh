#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

status=0
tmp=$(mktemp -d)
trap 'cd "$ROOT"; rm -rf "$tmp"' EXIT

for template in proposal.md spec.md design.md test-plan.md tasks.md; do
  if [ ! -f "$ROOT/schemas/ddd-driven/templates/$template" ]; then
    echo "Missing template: schemas/ddd-driven/templates/$template"
    status=1
  fi
done

if ! grep -q '^version: 4$' "$ROOT/schemas/ddd-driven/schema.yaml"; then
  echo "Expected schemas/ddd-driven/schema.yaml to declare version: 4"
  status=1
fi

mkdir -p "$tmp/openspec/schemas"
cp -r "$ROOT/schemas/ddd-driven" "$tmp/openspec/schemas/ddd-driven"

echo "== openspec schema validate ddd-driven (temp copy) =="
(
  cd "$tmp"
  openspec schema validate ddd-driven
)
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "EXIT_CODE=$status"
exit "$status"
