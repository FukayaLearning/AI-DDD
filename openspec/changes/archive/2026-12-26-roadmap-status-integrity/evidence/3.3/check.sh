#!/bin/sh
set -u

status=0

python3 - <<'PY' || status=1
import glob, re, sys

hits = 0
for path in sorted(glob.glob("openspec/specs/*/spec.ja.md")):
    with open(path, encoding="utf-8") as f:
        for i, line in enumerate(f, 1):
            cleaned = re.sub(r"（(MUST NOT|MUST|SHALL NOT|SHALL|MAY|SHOULD NOT|SHOULD)）", "", line)
            cleaned = re.sub(r"`[^`]*`", "", cleaned)
            if re.search(r"\b(MUST|SHALL|MAY|SHOULD)\b", cleaned):
                print(f"FAIL: {path}:{i}: {line.rstrip()}")
                hits += 1

print(f"Remaining non-parenthesized RFC 2119 tokens: {hits}")
if hits > 0:
    sys.exit(1)
PY

node bin/ai-ddd.js roadmap --check --target . || status=1
node bin/ai-ddd.js glossary --check --target . || status=1
node bin/ai-ddd.js verify --target . || status=1

echo "EXIT_CODE=$status"
exit "$status"
