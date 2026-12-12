import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { AutoDM, signatureFromHeaders, verifyWebhook, type WebhookEvent, WebhookVerificationError } from '../src';
import { readJson } from './helpers';

interface Vectors {
  secret: string;
  toleranceSeconds: number;
  cases: { name: string; payload: string; header: string; now: number; expect: 'ok' | { error: string } }[];
}

const vectors = readJson<Vectors>('webhooks/signatures.json');
const eventTypes = readJson<string[]>('webhooks/events/index.json');

describe('shared signature vectors', () => {
  it.each(vectors.cases.map((c) => [c.name, c] as const))('%s', async (_name, c) => {
    const run = verifyWebhook(c.payload, c.header, vectors.secret, {
      now: c.now,
      toleranceSeconds: vectors.toleranceSeconds,
    });
    if (c.expect === 'ok') {
      await expect(run).resolves.toEqual(JSON.parse(c.payload));
    } else {
      await expect(run).rejects.toBeInstanceOf(WebhookVerificationError);
      await expect(run).rejects.toMatchObject({ code: c.expect.error });
    }
  });

  it('accepts the payload as bytes', async () => {
    const c = vectors.cases[0];
    if (!c) throw new Error('no vectors');
    const bytes = new TextEncoder().encode(c.payload);
    await expect(verifyWebhook(bytes, c.header, vectors.secret, { now: c.now })).resolves.toMatchObject({
      type: 'contact.created',
    });
    await expect(verifyWebhook(bytes.buffer, c.header, vectors.secret, { now: c.now })).resolves.toBeTruthy();
  });
});

describe('every event fixture', () => {
  const secret = 'whsec_fixture';
  const sign = (body: string, t: number) =>
    `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;

  it.each(eventTypes)('%s verifies and narrows by type', async (type) => {
    const body = JSON.stringify(readJson(`webhooks/events/${type}.json`));
    const now = Math.floor(Date.now() / 1000);
    const event: WebhookEvent = await verifyWebhook(body, sign(body, now), secret);
    expect(event.type).toBe(type);
    expect(event.id).toMatch(/^evt_/);
    if (event.type === 'shop.order.refunded') expect(typeof event.data.amountMinor).toBe('number');
  });
});

describe('client.webhooks', () => {
  const c = vectors.cases[0];
  if (!c) throw new Error('no vectors');

  it('reads the signature from Fetch Headers and from a Node headers record', async () => {
    expect(signatureFromHeaders(new Headers({ 'AutoDM-Signature': c.header }))).toBe(c.header);
    expect(signatureFromHeaders({ 'autodm-signature': [c.header] })).toBe(c.header);
    const client = new AutoDM({ apiKey: 'adpk_test', webhookSecret: vectors.secret });
    const event = await client.webhooks.verify(c.payload, { 'AutoDM-Signature': c.header }, { now: c.now });
    expect(event.type).toBe('contact.created');
  });

  it('needs a secret', () => {
    const client = new AutoDM({ apiKey: 'adpk_test' });
    expect(() => client.webhooks.verify(c.payload, c.header)).toThrow(/webhook secret/);
  });
});
