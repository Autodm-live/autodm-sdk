#!/usr/bin/env bash
# Runs the tests and fails when hand-written code (everything except types.gen.go) is under the floor.
set -euo pipefail
cd "$(dirname "$0")/.."
FLOOR="${COVERAGE_FLOOR:-90}"
go test -race -coverprofile=cover.out ./...
grep -v 'types.gen.go' cover.out > cover.hand.out
total=$(go tool cover -func=cover.hand.out | awk '/^total:/ { sub("%", "", $3); print $3 }')
rm -f cover.out cover.hand.out
echo "hand-written coverage: ${total}% (floor ${FLOOR}%)"
awk -v t="$total" -v f="$FLOOR" 'BEGIN { exit (t + 0 < f + 0) }'
