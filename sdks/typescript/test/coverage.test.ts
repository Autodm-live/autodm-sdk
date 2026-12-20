import { describe, expect, it } from 'vitest';
import { AutoDM } from '../src';
import { json, mockFetch, readJson } from './helpers';

interface Spec {
  paths: Record<string, Record<string, { operationId: string }>>;
}

const IGNORED = new Set(['getOpenApi']);

describe('spec coverage', () => {
  it('has an SDK method for every operation in spec/openapi.json, and nothing else', async () => {
    const spec = readJson<Spec>('../spec/openapi.json');
    const expected = new Set<string>();
    for (const [path, ops] of Object.entries(spec.paths)) {
      for (const [method, op] of Object.entries(ops)) {
        if (!IGNORED.has(op.operationId)) expected.add(`${method.toUpperCase()} ${path}`);
      }
    }

    const { fetch, calls } = mockFetch(() =>
      json(200, {
        accounts: [],
        templates: [],
        flows: [],
        automations: [],
        contacts: [],
        messages: [],
        page: 1,
        totalPages: 1,
      }),
    );
    const sdk = new AutoDM({ apiKey: 'k', fetch, baseURL: 'https://x.test' });
    const id = '{id}';
    await sdk.automations.list();
    await sdk.automations.create({} as never);
    await sdk.automations.retrieve(id);
    await sdk.automations.pause(id);
    await sdk.automations.resume(id);
    await sdk.automations.stats(id);
    await sdk.templates.list();
    await sdk.templates.create({} as never);
    await sdk.templates.retrieve(id);
    await sdk.whatsapp.accounts.list();
    await sdk.whatsapp.templates.list({ accountId: 'a' });
    await sdk.whatsapp.flows.list({ accountId: 'a' });
    await sdk.whatsapp.contacts.list({ accountId: 'a' });
    await sdk.whatsapp.contacts.create({} as never);
    await sdk.whatsapp.contacts.retrieve(id);
    await sdk.whatsapp.contacts.update(id, {});
    await sdk.whatsapp.contacts.delete(id);
    await sdk.whatsapp.messages.send({} as never);
    await sdk.whatsapp.messages.list();
    await sdk.whatsapp.messages.retrieve(id);

    const called = new Set(calls.map((c) => `${c.method} ${decodeURIComponent(c.url.pathname)}`));
    expect([...called].sort()).toEqual([...expected].sort());
  });
});
