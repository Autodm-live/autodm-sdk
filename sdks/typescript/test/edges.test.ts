import { describe, expect, it } from 'vitest';
import {
  APIError,
  AutoDM,
  ConflictError,
  PermissionDeniedError,
  RateLimitError,
  UnprocessableEntityError,
} from '../src';
import { json, mockFetch } from './helpers';

const client = (fetch: typeof globalThis.fetch, extra = {}) =>
  new AutoDM({ apiKey: 'k', fetch, baseURL: 'https://api.test/v1', maxRetries: 0, ...extra });

const pageOf = (key: string, items: unknown[], page: number, totalPages: number) =>
  json(200, { [key]: items, total: 3, page, limit: 2, totalPages });

describe('every listAll walks pages', () => {
  it.each([
    ['templates', (c: AutoDM) => c.templates.listAll({ limit: 2 })],
    ['contacts', (c: AutoDM) => c.whatsapp.contacts.listAll({ accountId: 'a', limit: 2 })],
    ['messages', (c: AutoDM) => c.whatsapp.messages.listAll({ limit: 2 })],
  ] as const)('%s', async (key, iterate) => {
    const { fetch, calls } = mockFetch(pageOf(key, [{ id: '1' }, { id: '2' }], 1, 2), pageOf(key, [{ id: '3' }], 2, 2));
    const ids: unknown[] = [];
    for await (const item of iterate(client(fetch))) ids.push((item as { id: string }).id);
    expect(ids).toEqual(['1', '2', '3']);
    expect(calls).toHaveLength(2);
  });

  it('starts at the given page and stops on an empty page', async () => {
    const { fetch, calls } = mockFetch(pageOf('automations', [], 3, 9));
    const items = [];
    for await (const item of client(fetch).automations.listAll({ page: 3 })) items.push(item);
    expect(items).toEqual([]);
    expect(calls[0]?.url.searchParams.get('page')).toBe('3');
  });
});

describe('error mapping', () => {
  it.each([
    [403, PermissionDeniedError],
    [409, ConflictError],
    [422, UnprocessableEntityError],
    [418, APIError],
  ])('%i', async (status, ErrorClass) => {
    const { fetch } = mockFetch(json(status, { message: 'nope' }));
    const error = await client(fetch)
      .templates.retrieve('t')
      .catch((e) => e);
    expect(error).toBeInstanceOf(ErrorClass);
    expect(error.message).toBe(`${status}: nope`);
  });

  it('keeps plain-text and empty bodies', async () => {
    const text = mockFetch(new Response('Bad Gateway', { status: 418, headers: { 'content-type': 'text/plain' } }));
    const a = await client(text.fetch)
      .templates.list()
      .catch((e) => e);
    expect(a.body).toBe('Bad Gateway');
    expect(a.message).toBe('418: Bad Gateway');

    const empty = mockFetch(new Response(null, { status: 418 }));
    const b = await client(empty.fetch)
      .templates.list()
      .catch((e) => e);
    expect(b.body).toBeUndefined();
    expect(b.message).toBe('418: request failed');
  });

  it('keeps a JSON content type with an invalid body as text', async () => {
    const { fetch } = mockFetch(
      new Response('{oops', { status: 418, headers: { 'content-type': 'application/json' } }),
    );
    const error = await client(fetch)
      .templates.list()
      .catch((e) => e);
    expect(error.body).toBe('{oops');
  });

  it('reads Retry-After as an HTTP date and ignores junk', () => {
    const later = new Date(Date.now() + 30_000).toUTCString();
    expect(new RateLimitError(429, {}, new Headers({ 'retry-after': later })).retryAfterSeconds).toBeGreaterThan(25);
    expect(new RateLimitError(429, {}, new Headers({ 'retry-after': 'soon' })).retryAfterSeconds).toBeNull();
    expect(new RateLimitError(429, {}, new Headers()).retryAfterSeconds).toBeNull();
    expect(new RateLimitError(429, {}, new Headers({ 'ratelimit-limit': 'x' })).rateLimit.limit).toBeNull();
  });
});

describe('request options', () => {
  it('a caller abort is not retried or wrapped', async () => {
    const controller = new AbortController();
    const fetch = ((_: unknown, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        controller.abort();
      })) as typeof globalThis.fetch;
    const error = await client(fetch, { maxRetries: 2 })
      .automations.list({}, { signal: controller.signal })
      .catch((e) => e);
    expect(error).toBeInstanceOf(DOMException);
  });

  it('per-request headers and default headers are sent', async () => {
    const { fetch, calls } = mockFetch(json(200, { templates: [] }));
    await client(fetch, { defaultHeaders: { 'X-Team': 'growth' } }).whatsapp.templates.list(
      { accountId: 'a' },
      { headers: { 'X-Trace': '1' } },
    );
    expect(calls[0]?.headers['x-team']).toBe('growth');
    expect(calls[0]?.headers['x-trace']).toBe('1');
  });

  it('templates.create and contacts.create send POST bodies', async () => {
    const { fetch, calls } = mockFetch(json(201, { id: 'x' }));
    await client(fetch).templates.create({ name: 'T' } as never);
    await client(fetch).whatsapp.contacts.create({ accountId: 'a', phone: '1' } as never);
    expect(calls.map((c) => [c.method, c.url.pathname])).toEqual([
      ['POST', '/v1/templates'],
      ['POST', '/v1/whatsapp/contacts'],
    ]);
  });
});
