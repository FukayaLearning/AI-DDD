#!/bin/sh
set -u

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT" || exit 1

status=0

echo "== Check LICENSE canonical MIT structure =="
if [ ! -f "LICENSE" ]; then
  echo "FAIL: LICENSE is missing"
  status=1
else
  lines=$(wc -l < "LICENSE" | tr -d ' ')
  echo "LICENSE line count: $lines"
  if [ "$lines" -ne 21 ]; then
    echo "FAIL: expected 21 lines in LICENSE, got $lines"
    status=1
  fi
  line1=$(sed -n '1p' "LICENSE")
  line3=$(sed -n '3p' "LICENSE")
  if [ "$line1" != "MIT License" ]; then
    echo "FAIL: line 1 must be 'MIT License', got '$line1'"
    status=1
  fi
  if [ "$line3" != "Copyright (c) 2026 Takashi Fukaya" ]; then
    echo "FAIL: line 3 must be 'Copyright (c) 2026 Takashi Fukaya', got '$line3'"
    status=1
  fi
  for phrase in \
    'Permission is hereby granted, free of charge, to any person obtaining a copy' \
    'The above copyright notice and this permission notice shall be included in all' \
    'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR'; do
    if ! grep -Fq "$phrase" "LICENSE"; then
      echo "FAIL: missing MIT clause: $phrase"
      status=1
    fi
  done
fi

echo "== Check package.json valid JSON and license field =="
node -e "const fs = require('fs'); const p = JSON.parse(fs.readFileSync('package.json', 'utf8')); console.log('package.json license:', p.license); if (p.license !== 'MIT') process.exit(1);"
rc=$?
if [ "$rc" -ne 0 ]; then
  status=$rc
fi

echo "EXIT_CODE=$status"
exit "$status"
