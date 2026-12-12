#!/usr/bin/env bash
# Runs a command in the Rust 1.85 (MSRV) dev image with this folder and the shared spec/fixtures mounted.
set -euo pipefail
cd "$(dirname "$0")"
root="$(cd ../.. && pwd)"
exec docker run --rm --user "$(id -u):$(id -g)" -e CARGO_HOME=/repo/sdks/rust/.cargo-cache \
  -v "$root:/repo" -w /repo/sdks/rust "${RUST_IMAGE:-autodm-sdk-rust-dev}" "$@"
