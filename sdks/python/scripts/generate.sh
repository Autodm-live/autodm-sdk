#!/usr/bin/env bash
# Regenerates the Pydantic models from spec/openapi.json. Run from sdks/python.
set -euo pipefail
uvx --from 'datamodel-code-generator==0.104.0' --with 'ruff==0.17.6' datamodel-codegen \
  --input ../../spec/openapi.json \
  --input-file-type openapi \
  --openapi-scopes schemas \
  --output src/autodm_sdk/_generated/models.py \
  --output-model-type pydantic_v2.BaseModel \
  --target-python-version 3.11 \
  --use-union-operator \
  --use-standard-collections \
  --use-annotated \
  --field-constraints \
  --enum-field-as-literal all \
  --use-schema-description \
  --use-double-quotes \
  --formatters ruff-format \
  --disable-timestamp \
  --strict-nullable \
  --extra-fields allow \
  --collapse-root-models \
  --custom-file-header '# Generated from spec/openapi.json by scripts/generate.sh. Do not edit by hand.'
