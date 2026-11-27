#!/bin/sh
set -u
cd "$(git rev-parse --show-toplevel)"

echo "== npm test =="
npm test
status=$?

echo "EXIT_CODE=$status"
exit "$status"
