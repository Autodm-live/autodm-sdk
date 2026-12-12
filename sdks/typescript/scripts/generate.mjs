#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import openapiTS, { astToString } from 'openapi-typescript';

const specUrl = new URL('../../../spec/openapi.json', import.meta.url);
const out = new URL('../src/generated/schema.ts', import.meta.url);

const spec = JSON.parse(await readFile(specUrl, 'utf8'));
const ast = await openapiTS(spec, { alphabetize: true, immutable: false, exportType: true });
const header = '// Generated from spec/openapi.json by scripts/generate.mjs. Do not edit by hand.\n\n';
await writeFile(out, header + astToString(ast));
console.log('src/generated/schema.ts written');
