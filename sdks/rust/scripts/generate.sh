#!/usr/bin/env bash
# Regenerates src/models from spec/openapi.json (via the 3.0 copy, see scripts/spec-3.0.mjs) with openapi-generator (serde models only).
# The webhook union is hand-written in src/webhooks.rs, so the generated one is dropped.
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(cd ../.. && pwd)"
node "$root/scripts/spec-3.0.mjs" >/dev/null
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
docker run --rm --user "$(id -u):$(id -g)" -v "$root/spec:/spec:ro" -v "$work:/out" \
  openapitools/openapi-generator-cli:v7.14.0 generate \
  -i /spec/build/openapi-3.0.json -g rust -o /out \
  --global-property models,supportingFiles=mod.rs,modelDocs=false,modelTests=false \
  --additional-properties packageName=autodm_sdk,avoidBoxedModels=true,hideGenerationTimestamp=true \
  >/dev/null
rm -rf src/models
mkdir -p src
cp -R "$work/src/models" src/models
rm -f src/models/webhook_event.rs
grep -v -E '^pub (mod webhook_event|use self::webhook_event::)' src/models/mod.rs > src/models/mod.rs.tmp
mv src/models/mod.rs.tmp src/models/mod.rs
echo "src/models: $(ls src/models | wc -l | tr -d ' ') files"
if command -v rustfmt >/dev/null 2>&1; then
  rustfmt --edition 2024 src/models/*.rs
else
  docker run --rm --user "$(id -u):$(id -g)" -v "$PWD:/crate" -w /crate "${RUST_IMAGE:-autodm-sdk-rust-dev}" \
    sh -c 'rustfmt --edition 2024 src/models/*.rs'
fi
