#!/usr/bin/env node
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';

const spec = JSON.parse(await readFile(new URL('../spec/openapi.json', import.meta.url), 'utf8'));
const dir = new URL('../fixtures/webhooks/events/', import.meta.url);
await mkdir(dir, { recursive: true });
for (const file of await readdir(dir)) await rm(new URL(file, dir));

const types = Object.keys(spec.webhooks).sort();
for (const type of types) {
  const example = spec.webhooks[type].post.requestBody.content['application/json'].examples?.sample?.value;
  if (!example) throw new Error(`webhooks.${type} has no sample example`);
  await writeFile(new URL(`${type}.json`, dir), `${JSON.stringify(example, null, 2)}\n`);
}
await writeFile(new URL('index.json', dir), `${JSON.stringify(types, null, 2)}\n`);
console.log(`fixtures/webhooks/events: ${types.length} events`);
