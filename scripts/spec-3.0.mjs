#!/usr/bin/env node
// Writes spec/build/openapi-3.0.json: the same API as spec/openapi.json, expressed in OpenAPI 3.0.3 for
// generators whose 3.1 support is incomplete (openapi-generator for Rust, PHP and Java).
//   type: [X, "null"]          -> type: X, nullable: true
//   oneOf: [{$ref}, {type: null}] -> allOf: [{$ref}], nullable: true
//   const: v                   -> enum: [v]
// Webhook payloads stay available as components (the *Event schemas); the 3.1-only `webhooks` key is dropped.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const spec = JSON.parse(readFileSync(new URL('../spec/openapi.json', import.meta.url), 'utf8'));

function convert(node) {
  if (Array.isArray(node)) return node.map(convert);
  if (!node || typeof node !== 'object') return node;
  let out = {};
  for (const [key, value] of Object.entries(node)) out[key] = convert(value);

  if (Array.isArray(out.type)) {
    const types = out.type.filter((t) => t !== 'null');
    const nullable = types.length !== out.type.length;
    out.type = types.length === 1 ? types[0] : types;
    if (Array.isArray(out.type)) {
      out.oneOf = out.type.map((t) => ({ type: t }));
      delete out.type;
    }
    if (nullable) out.nullable = true;
    if (Array.isArray(out.enum)) out.enum = out.enum.filter((v) => v !== null);
  }
  if (Array.isArray(out.oneOf) && out.oneOf.some((s) => s && s.type === 'null')) {
    const rest = out.oneOf.filter((s) => !(s && s.type === 'null'));
    delete out.oneOf;
    if (rest.length === 1 && rest[0].$ref) out = { ...out, allOf: rest, nullable: true };
    else if (rest.length === 1) out = { ...out, ...rest[0], nullable: true };
    else out = { ...out, oneOf: rest, nullable: true };
  }
  if ('const' in out) {
    out.enum = [out.const];
    delete out.const;
  }
  if (out.examples && !Array.isArray(out.examples) && out.schema === undefined) {
    // Media-type examples are valid 3.0 too; schema-level `examples` arrays are not.
  } else if (Array.isArray(out.examples)) {
    delete out.examples;
  }
  return out;
}

const converted = convert(spec);
converted.openapi = '3.0.3';
delete converted.webhooks;
mkdirSync(new URL('../spec/build/', import.meta.url), { recursive: true });
writeFileSync(new URL('../spec/build/openapi-3.0.json', import.meta.url), `${JSON.stringify(converted, null, 2)}\n`);
console.log('spec/build/openapi-3.0.json written');
