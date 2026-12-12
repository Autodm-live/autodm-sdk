#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';

const DEFAULT_SOURCE = 'https://api.autodm.live/public/v1/openapi.json';
const SERVER_URL = 'https://api.autodm.live/public/v1';
const OUT = new URL('../spec/openapi.json', import.meta.url);

const fromFlag = process.argv.indexOf('--from');
const source = fromFlag > -1 ? process.argv[fromFlag + 1] : DEFAULT_SOURCE;

async function load(src) {
  if (/^https?:\/\//.test(src)) {
    const res = await fetch(src, { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`GET ${src} returned ${res.status}`);
    return res.json();
  }
  return JSON.parse(await readFile(src, 'utf8'));
}

const doc = await load(source);
if (!String(doc.openapi).startsWith('3.1')) {
  throw new Error(`Expected an OpenAPI 3.1 document, got ${doc.openapi}. The SDKs need the webhooks section.`);
}
if (!doc.webhooks || Object.keys(doc.webhooks).length === 0) {
  throw new Error('The document has no webhooks section.');
}
doc.servers = [{ url: SERVER_URL, description: 'Production' }];

await writeFile(OUT, `${JSON.stringify(doc, null, 2)}\n`);
console.log(`spec/openapi.json <- ${source} (${Object.keys(doc.paths).length} paths, ${Object.keys(doc.webhooks).length} webhooks)`);
