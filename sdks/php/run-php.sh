#!/usr/bin/env bash
# Runs a command in the pinned PHP image with this folder and the shared spec/fixtures mounted.
set -euo pipefail
cd "$(dirname "$0")"
root="$(cd ../.. && pwd)"
exec docker run --rm --user "$(id -u):$(id -g)" -e XDEBUG_MODE=coverage \
  -v "$root:/repo" -w /repo/sdks/php "${PHP_IMAGE:-php:8.2-cli}" "$@"
