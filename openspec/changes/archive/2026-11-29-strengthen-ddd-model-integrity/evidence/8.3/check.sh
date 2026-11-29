#!/bin/sh
set -u
cd "$(git rev-parse --show-toplevel)"

status=0
for task in 1.3 2.3 7.3 7.4; do
  dir="openspec/changes/strengthen-ddd-model-integrity/evidence/$task"
  for file in README.md check.sh result.txt; do
    if [ ! -f "$dir/$file" ]; then
      echo "Missing $dir/$file"
      status=1
    fi
  done
  if ! grep -q 'EXIT_CODE=0' "$dir/result.txt" 2>/dev/null; then
    echo "Missing successful EXIT_CODE=0 in $dir/result.txt"
    status=1
  fi
done

echo "EXIT_CODE=$status"
exit "$status"
