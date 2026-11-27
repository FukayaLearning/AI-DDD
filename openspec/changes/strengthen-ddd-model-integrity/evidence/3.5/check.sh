#!/bin/sh
set -u
cd "$(git rev-parse --show-toplevel)"
sh openspec/changes/strengthen-ddd-model-integrity/evidence/lib/check-context.sh typescript
