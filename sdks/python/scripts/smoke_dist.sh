#!/usr/bin/env bash
# Builds the wheel and sdist, installs the wheel into a clean virtualenv, and uses it like a customer would.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist
uv build --quiet
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
uv venv --quiet --python 3.11 "$work/venv"
uv pip install --quiet --python "$work/venv/bin/python" dist/*.whl
cp ../../fixtures/webhooks/signatures.json "$work/vectors.json"
cd "$work"
./venv/bin/python - <<'PY'
import json
import autodm_sdk
from autodm_sdk import AutoDM, verify_webhook, models

v = json.load(open("vectors.json"))
c = v["cases"][0]
event = verify_webhook(c["payload"], c["header"], v["secret"], now=c["now"])
assert isinstance(event, models.ContactCreatedEvent), type(event)
with AutoDM(api_key="k") as client:
    assert callable(client.whatsapp.messages.send)
import importlib.resources as r
assert r.files("autodm_sdk").joinpath("py.typed").is_file(), "py.typed missing from the wheel"
print("wheel ok", autodm_sdk.__version__)
PY
