#!/bin/sh
set -eu

status=0

echo "=== git check-attr linguist-generated (expected: true) ==="
for f in \
  docs/roadmap.md \
  docs/roadmap.ja.md \
  docs/traceability/matrix.md \
  examples/typescript/docs/traceability/matrix.md \
  examples/python/docs/traceability/matrix.md \
  examples/go/docs/traceability/matrix.md \
  examples/rust/docs/traceability/matrix.md
do
  out="$(git check-attr linguist-generated -- "$f")"
  echo "$out"
  case "$out" in
    *"linguist-generated: true") ;;
    *) echo "FAIL: expected true for $f"; status=1 ;;
  esac
done

echo "=== git check-attr linguist-generated for translations (expected: unspecified) ==="
for f in \
  docs/glossary.ja.md \
  docs/issues/ISS-0023-CHORE.ja.md \
  openspec/specs/issue-roadmap/spec.ja.md
do
  out="$(git check-attr linguist-generated -- "$f")"
  echo "$out"
  case "$out" in
    *"linguist-generated: unspecified") ;;
    *) echo "FAIL: expected unspecified for $f"; status=1 ;;
  esac
done

echo "=== do-not-edit header check on existing generated files ==="
for f in \
  docs/roadmap.md \
  docs/roadmap.ja.md \
  examples/typescript/docs/traceability/matrix.md \
  examples/python/docs/traceability/matrix.md \
  examples/go/docs/traceability/matrix.md \
  examples/rust/docs/traceability/matrix.md
do
  if [ -f "$f" ]; then
    head -n 3 "$f" | grep -iq "do not edit" && echo "OK: $f" || { echo "FAIL: missing 'do not edit' header in $f"; status=1; }
  fi
done

echo "EXIT_CODE=$status"
exit "$status"
