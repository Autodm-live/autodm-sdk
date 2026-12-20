import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  APIConnectionError,
  APITimeoutError,
  AuthenticationError,
  AutoDM,
  BadRequestError,
  InternalServerError,
  NotFoundError,
  RateLimitError,
  VERSION,
} from '../src';
import { json, mockFetch } from './helpers';

const page = (items: unknown[], pageNo: number, totalPages: number) =>
  json(200, { automations: items, total: 3, page: pageNo, limit: 2, totalPages });

const client = (fetch: typeof globalThis.fetch, extra = {}) =>
  new AutoDM({ apiKey: 'adpk_test', fetch, baseURL: 'https://api.test/public/v1', ...extra });

afterEach(() => vi.unstubAllEnvs());

describe('requests', () => {
  it('sends the key, SDK headers and query to the right URL', async () => {
    const { fetch, calls } = mockFetch(page([], 1, 1));
    await client(fetch).automations.list({ page: 2, limit: 50 });
    const call = calls[0];
    expect(call?.url.toString()).toBe('https://api.test/public/v1/automations?page=2&limit=50');
    expect(call?.headers.authorization).toBe('Bearer adpk_test');
    expect(call?.headers['x-autodm-sdk']).toBe(`typescript/${VERSION}`);
    expect(call?.headers['content-type']).toBeUndefined();
  });

  it('encodes ids in paths and sends JSON bodies', async () => {
    const { fetch, calls } = mockFetch(json(200, { id: 'c1' }));
    await client(fetch).whatsapp.contacts.update('a/b', { name: 'Jane' });
    expect(calls[0]?.url.pathname).toBe('/public/v1/whatsapp/contacts/a%2Fb');
    expect(calls[0]?.method).toBe('PATCH');
    expect(calls[0]?.body).toEqual({ name: 'Jane' });
    expect(calls[0]?.headers['content-type']).toBe('application/json');
  });

  it('reads the key and base URL from the environment', async () => {
    vi.stubEnv('AUTODM_API_KEY', 'adpk_env');
    vi.stubEnv('AUTODM_BASE_URL', 'https://env.test/v1');
    const { fetch, calls } = mockFetch(json(200, { accounts: [] }));
    await new AutoDM({ fetch }).whatsapp.accounts.list();
    expect(calls[0]?.url.toString()).toBe('https://env.test/v1/whatsapp/accounts');
    expect(calls[0]?.headers.authorization).toBe('Bearer adpk_env');
  });

  it('fails fast without a key', () => {
    vi.stubEnv('AUTODM_API_KEY', '');
    expect(() => new AutoDM()).toThrow(/AUTODM_API_KEY/);
  });
});

describe('errors', () => {
  it.each([
    [400, BadRequestError],
    [401, AuthenticationError],
    [404, NotFoundError],
    [500, InternalServerError],
  ])('maps %i to its error class', async (status, ErrorClass) => {
    const { fetch } = mockFetch(json(status, { statusCode: status, message: ['name is required', 'bad id'] }));
    const error = await client(fetch, { maxRetries: 0 })
      .automations.retrieve('x')
      .catch((e) => e);
    expect(error).toBeInstanceOf(ErrorClass);
    expect(error.status).toBe(status);
    expect(error.message).toBe(`${status}: name is required; bad id`);
  });

  it('exposes rate limit headers and Retry-After', async () => {
    const { fetch } = mockFetch(
      json(429, { message: 'Too many' }, { 'retry-after': '42', 'ratelimit-remaining': '0', 'ratelimit-limit': '60' }),
    );
    const error = await client(fetch, { maxRetries: 0 })
      .automations.list()
      .catch((e) => e);
    expect(error).toBeInstanceOf(RateLimitError);
    expect(error.retryAfterSeconds).toBe(42);
    expect(error.rateLimit).toEqual({ limit: 60, remaining: 0, resetSeconds: null });
  });
});

describe('retries', () => {
  it('retries GET on 503 and 429, honouring Retry-After', async () => {
    const { fetch, calls } = mockFetch(
      json(503, {}, { 'retry-after': '0' }),
      json(429, {}, { 'retry-after': '0' }),
      json(200, { accounts: [] }),
    );
    await expect(client(fetch).whatsapp.accounts.list()).resolves.toEqual([]);
    expect(calls.map((c) => c.headers['x-autodm-retry-count'])).toEqual(['0', '1', '2']);
  });

  it('gives up after maxRetries', async () => {
    const { fetch, calls } = mockFetch(json(503, {}, { 'retry-after': '0' }));
    await expect(client(fetch, { maxRetries: 1 }).automations.list()).rejects.toBeInstanceOf(InternalServerError);
    expect(calls).toHaveLength(2);
  });

  it('does not retry a non-idempotent POST on 5xx or connection errors', async () => {
    const five = mockFetch(json(500, {}, { 'retry-after': '0' }));
    await expect(client(five.fetch).automations.create({} as never)).rejects.toBeInstanceOf(InternalServerError);
    expect(five.calls).toHaveLength(1);

    const down = mockFetch(new TypeError('fetch failed'));
    await expect(client(down.fetch).templates.create({} as never)).rejects.toBeInstanceOf(APIConnectionError);
    expect(down.calls).toHaveLength(1);
  });

  it('retries a POST on 429, which is refused before it runs', async () => {
    const { fetch, calls } = mockFetch(json(429, {}, { 'retry-after': '0' }), json(201, { id: 'a1' }));
    await expect(client(fetch).automations.create({} as never)).resolves.toEqual({ id: 'a1' });
    expect(calls).toHaveLength(2);
  });

  it('retries GET on connection errors', async () => {
    const { fetch, calls } = mockFetch(new TypeError('fetch failed'), json(200, { accounts: [] }));
    await expect(client(fetch, { maxRetries: 1 }).whatsapp.accounts.list()).resolves.toEqual([]);
    expect(calls).toHaveLength(2);
  });

  it('lists published Flows for the number and sends the chosen string ID unchanged', async () => {
    const accountId = 'acc';
    const flowId = '9007199254740993';
    const published = { id: flowId, name: 'Feedback', categories: ['SURVEY'] };
    const { fetch, calls } = mockFetch(
      json(200, { flows: [published] }),
      json(201, { type: 'flow', flowId, status: 'ACCEPTED' }),
    );
    const { whatsapp } = client(fetch);
    const flows = await whatsapp.flows.list({ accountId });
    expect(calls[0]?.url.searchParams.get('accountId')).toBe(accountId);
    expect(flows).toEqual([published]);
    const selected = flows[0];
    if (!selected) throw new Error('Expected a published Flow');
    const flow = { flowId: selected.id, body: 'How was your visit?', cta: 'Give feedback' };
    const sent = await whatsapp.messages.send({ accountId, contactId: 'contact', flow });
    expect(calls[1]?.body).toMatchObject({ accountId, contactId: 'contact', flow });
    expect(sent.flowId).toBe(flowId);
  });

  it('adds one idempotencyKey to a WhatsApp send and keeps it across retries', async () => {
    const { fetch, calls } = mockFetch(json(503, {}, { 'retry-after': '0' }), json(201, { id: 'm1' }));
    await client(fetch).whatsapp.messages.send({ accountId: 'acc', to: '919800000000', text: { body: 'Hi' } } as never);
    const keys = calls.map((c) => (c.body as { idempotencyKey: string }).idempotencyKey);
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(keys[1]).toBe(keys[0]);
  });

  it('keeps a caller idempotencyKey', async () => {
    const { fetch, calls } = mockFetch(json(201, { id: 'm1' }));
    await client(fetch).whatsapp.messages.send({ accountId: 'acc', idempotencyKey: 'order-42' } as never);
    expect((calls[0]?.body as { idempotencyKey?: string } | undefined)?.idempotencyKey).toBe('order-42');
  });

  it('times out', async () => {
    const hang = () => new Promise<Response>(() => {});
    const fetch = ((_: unknown, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        void hang();
      })) as typeof globalThis.fetch;
    await expect(client(fetch, { timeout: 20, maxRetries: 0 }).automations.list()).rejects.toBeInstanceOf(
      APITimeoutError,
    );
  });
});

describe('pagination', () => {
  it('listAll walks every page', async () => {
    const { fetch, calls } = mockFetch(page([{ id: '1' }, { id: '2' }], 1, 2), page([{ id: '3' }], 2, 2));
    const ids: string[] = [];
    for await (const automation of client(fetch).automations.listAll({ limit: 2 })) ids.push(automation.id);
    expect(ids).toEqual(['1', '2', '3']);
    expect(calls.map((c) => c.url.searchParams.get('page'))).toEqual(['1', '2']);
  });
});
