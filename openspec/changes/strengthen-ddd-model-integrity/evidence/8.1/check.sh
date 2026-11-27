#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

status=0
tmp=$(mktemp -d)
trap 'cd "$ROOT"; rm -rf "$tmp"' EXIT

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

echo "== npm run verify:examples =="
npm run verify:examples
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "EXIT_CODE=$status"
exit "$status"
