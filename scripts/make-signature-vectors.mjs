#!/usr/bin/env node
import { createHmac } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const SECRET = 'whsec_test_not_a_real_secret';
const TOLERANCE = 300;
const T = 1765537500;

const event = JSON.parse(await readFile(new URL('../fixtures/webhooks/events/contact.created.json', import.meta.url), 'utf8'));
const payload = JSON.stringify(event);
const sign = (t, body, secret = SECRET) => createHmac('sha256', secret).update(`${t}.${body}`).digest('hex');
const good = sign(T, payload);

const cases = [
  { name: 'valid signature', payload, header: `t=${T},v1=${good}`, now: T + 30, expect: 'ok' },
  { name: 'valid at the edge of the tolerance', payload, header: `t=${T},v1=${good}`, now: T + TOLERANCE, expect: 'ok' },
  { name: 'one of several v1 signatures matches', payload, header: `t=${T},v1=${sign(T, payload, 'whsec_old')},v1=${good}`, now: T, expect: 'ok' },
  { name: 'unknown schemes are ignored', payload, header: `t=${T},v0=deadbeef,v1=${good}`, now: T, expect: 'ok' },
  { name: 'spaces around parts are allowed', payload, header: ` t=${T} , v1=${good} `, now: T, expect: 'ok' },
  { name: 'payload changed', payload: payload.replace('jane.doe', 'john.doe'), header: `t=${T},v1=${good}`, now: T, expect: { error: 'no_matching_signature' } },
  { name: 'wrong secret', payload, header: `t=${T},v1=${sign(T, payload, 'whsec_wrong')}`, now: T, expect: { error: 'no_matching_signature' } },
  { name: 'timestamp in header changed', payload, header: `t=${T + 1},v1=${good}`, now: T, expect: { error: 'no_matching_signature' } },
  { name: 'uppercase hex is not accepted', payload, header: `t=${T},v1=${good.toUpperCase()}`, now: T, expect: { error: 'no_matching_signature' } },
  { name: 'too old', payload, header: `t=${T},v1=${good}`, now: T + TOLERANCE + 1, expect: { error: 'timestamp_outside_tolerance' } },
  { name: 'too far in the future', payload, header: `t=${T},v1=${good}`, now: T - TOLERANCE - 1, expect: { error: 'timestamp_outside_tolerance' } },
  { name: 'empty header', payload, header: '', now: T, expect: { error: 'malformed_header' } },
  { name: 'no timestamp', payload, header: `v1=${good}`, now: T, expect: { error: 'malformed_header' } },
  { name: 'timestamp is not a number', payload, header: `t=abc,v1=${good}`, now: T, expect: { error: 'malformed_header' } },
  { name: 'no v1 signature', payload, header: `t=${T},v0=${good}`, now: T, expect: { error: 'malformed_header' } },
  { name: 'signed body is not JSON', payload: 'not json', header: `t=${T},v1=${sign(T, 'not json')}`, now: T, expect: { error: 'invalid_payload' } },
  {
    name: 'non-ASCII payload is signed as UTF-8',
    payload: JSON.stringify({ ...event, data: { contact: { ...event.data.contact, username: 'zoë.ñ ✓' } } }),
    header: `t=${T},v1=${sign(T, JSON.stringify({ ...event, data: { contact: { ...event.data.contact, username: 'zoë.ñ ✓' } } }))}`,
    now: T,
    expect: 'ok',
  },
];

const out = {
  description:
    'Shared webhook signature test vectors. Every SDK must give the same result for every case. ' +
    'Header: AutoDM-Signature. Signed content: "<t>.<raw body>" as UTF-8, HMAC-SHA256, lowercase hex, keyed with the full whsec_ secret.',
  secret: SECRET,
  toleranceSeconds: TOLERANCE,
  cases,
};
await writeFile(new URL('../fixtures/webhooks/signatures.json', import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
console.log(`fixtures/webhooks/signatures.json: ${cases.length} cases`);
