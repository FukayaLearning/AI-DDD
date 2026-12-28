#!/bin/sh
set -u

status=0

echo "=== openspec validate --specs ==="
openspec validate --specs || status=1

echo "=== openspec validate backfill-missing-specs --strict ==="
openspec validate backfill-missing-specs --strict || status=1

echo "=== Japanese spec RFC 2119 phrasing check ==="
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

echo "=== ai-ddd roadmap --check --base origin/master ==="
node bin/ai-ddd.js roadmap --check --target . --base origin/master || status=1

echo "=== ai-ddd glossary --check ==="
node bin/ai-ddd.js glossary --check --target . || status=1

echo "=== ai-ddd verify ==="
node bin/ai-ddd.js verify --target . || status=1

echo "=== ai-ddd evidence --check ==="
node bin/ai-ddd.js evidence --check --change backfill-missing-specs || status=1

echo "=== npm test -- --require-all ==="
npm test -- --require-all || status=1

echo "=== npm run verify:examples ==="
npm run verify:examples || status=1

echo "EXIT_CODE=$status"
exit "$status"
