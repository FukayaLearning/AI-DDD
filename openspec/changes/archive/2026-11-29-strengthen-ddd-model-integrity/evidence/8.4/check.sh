#!/bin/sh
set -u
cd "$(git rev-parse --show-toplevel)"

status=0
for task in 3.5 4.5 5.5 6.5; do
  dir="openspec/changes/strengthen-ddd-model-integrity/evidence/$task"
  for file in README.md review.md result.txt; do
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
