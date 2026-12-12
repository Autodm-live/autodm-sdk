import { VERSION } from '../version';
import { APIConnectionError, APIError, APITimeoutError, AutoDMError, parseRetryAfter } from './errors';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';
export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  /** Overrides the client timeout for this request, in milliseconds */
  timeout?: number;
  /** Overrides the client retry count for this request */
  maxRetries?: number;
  /** Cancels the request */
  signal?: AbortSignal;
  /** Extra headers for this request */
  headers?: Record<string, string>;
}

export interface HttpClientConfig {
  apiKey: string;
  baseURL: string;
  timeout: number;
  maxRetries: number;
  fetch: typeof fetch;
  defaultHeaders: Record<string, string>;
}

interface RequestSpec {
  method: HttpMethod;
  path: string;
  query?: Record<string, QueryValue> | undefined;
  body?: unknown;
  /** True when sending the request twice cannot do anything twice */
  idempotent: boolean;
}

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);
const MAX_RETRY_AFTER_SECONDS = 60;

export class HttpClient {
  constructor(private readonly config: HttpClientConfig) {}

  async request<T>(spec: RequestSpec, options: RequestOptions = {}): Promise<T> {
    const maxRetries = options.maxRetries ?? this.config.maxRetries;
    const url = this.buildURL(spec.path, spec.query);
    for (let attempt = 0; ; attempt++) {
      let response: Response;
      try {
        response = await this.send(url, spec, options, attempt);
      } catch (error) {
        if (options.signal?.aborted) throw error;
        if (error instanceof AutoDMError && spec.idempotent && attempt < maxRetries) {
          await sleep(backoffMs(attempt));
          continue;
        }
        throw error;
      }

      if (response.ok) return (await readBody(response)) as T;

      const body = await readBody(response);
      const retryable = RETRYABLE_STATUS.has(response.status) && (spec.idempotent || response.status === 429);
      if (retryable && attempt < maxRetries) {
        const retryAfter = parseRetryAfter(response.headers);
        const wait =
          retryAfter !== null && retryAfter <= MAX_RETRY_AFTER_SECONDS ? retryAfter * 1000 : backoffMs(attempt);
        await sleep(wait);
        continue;
      }
      throw APIError.from(response.status, body, response.headers);
    }
  }

  private async send(url: string, spec: RequestSpec, options: RequestOptions, attempt: number): Promise<Response> {
    const timeout = options.timeout ?? this.config.timeout;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    const onAbort = () => controller.abort();
    options.signal?.addEventListener('abort', onAbort, { once: true });

    const headers: Record<string, string> = {
      Accept: 'application/json',
      Authorization: `Bearer ${this.config.apiKey}`,
      'User-Agent': `autodm-sdk-typescript/${VERSION}`,
      'X-AutoDM-SDK': `typescript/${VERSION}`,
      'X-AutoDM-Retry-Count': String(attempt),
      ...this.config.defaultHeaders,
      ...options.headers,
    };
    if (spec.body !== undefined) headers['Content-Type'] = 'application/json';

    try {
      return await this.config.fetch(url, {
        method: spec.method,
        headers,
        body: spec.body === undefined ? undefined : JSON.stringify(spec.body),
        signal: controller.signal,
      });
    } catch (error) {
      if (options.signal?.aborted) throw error;
      if (controller.signal.aborted) throw new APITimeoutError(timeout);
      throw new APIConnectionError(undefined, { cause: error });
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', onAbort);
    }
  }

  private buildURL(path: string, query?: Record<string, QueryValue>): string {
    const url = new URL(this.config.baseURL.replace(/\/+$/, '') + path);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
    return url.toString();
  }
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  const type = response.headers.get('content-type') ?? '';
  if (type.includes('json')) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text;
}

function backoffMs(attempt: number): number {
  const base = Math.min(500 * 2 ** attempt, 8000);
  return base * (0.75 + Math.random() * 0.25);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function encodePath(value: string): string {
  return encodeURIComponent(value);
}
