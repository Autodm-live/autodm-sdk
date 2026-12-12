export class AutoDMError extends Error {
  override name = 'AutoDMError';
}

export interface RateLimitInfo {
  limit: number | null;
  remaining: number | null;
  resetSeconds: number | null;
}

export class APIError extends AutoDMError {
  override name = 'APIError';
  readonly status: number;
  readonly body: unknown;
  readonly headers: Headers;
  readonly rateLimit: RateLimitInfo;

  constructor(status: number, body: unknown, headers: Headers, message?: string) {
    super(message ?? APIError.messageFrom(status, body));
    this.status = status;
    this.body = body;
    this.headers = headers;
    this.rateLimit = parseRateLimit(headers);
  }

  static messageFrom(status: number, body: unknown): string {
    if (body && typeof body === 'object' && 'message' in body) {
      const message = (body as { message: unknown }).message;
      if (Array.isArray(message)) return `${status}: ${message.join('; ')}`;
      if (typeof message === 'string') return `${status}: ${message}`;
    }
    if (typeof body === 'string' && body) return `${status}: ${body.slice(0, 500)}`;
    return `${status}: request failed`;
  }

  static from(status: number, body: unknown, headers: Headers): APIError {
    switch (status) {
      case 400:
        return new BadRequestError(status, body, headers);
      case 401:
        return new AuthenticationError(status, body, headers);
      case 403:
        return new PermissionDeniedError(status, body, headers);
      case 404:
        return new NotFoundError(status, body, headers);
      case 409:
        return new ConflictError(status, body, headers);
      case 422:
        return new UnprocessableEntityError(status, body, headers);
      case 429:
        return new RateLimitError(status, body, headers);
      default:
        return status >= 500 ? new InternalServerError(status, body, headers) : new APIError(status, body, headers);
    }
  }
}

export class BadRequestError extends APIError {
  override name = 'BadRequestError';
}
export class AuthenticationError extends APIError {
  override name = 'AuthenticationError';
}
export class PermissionDeniedError extends APIError {
  override name = 'PermissionDeniedError';
}
export class NotFoundError extends APIError {
  override name = 'NotFoundError';
}
export class ConflictError extends APIError {
  override name = 'ConflictError';
}
export class UnprocessableEntityError extends APIError {
  override name = 'UnprocessableEntityError';
}
export class InternalServerError extends APIError {
  override name = 'InternalServerError';
}
export class RateLimitError extends APIError {
  override name = 'RateLimitError';
  get retryAfterSeconds(): number | null {
    return parseRetryAfter(this.headers);
  }
}

export class APIConnectionError extends AutoDMError {
  override name = 'APIConnectionError';
  constructor(message = 'Could not connect to the AutoDM API.', options?: { cause?: unknown }) {
    super(message, options);
  }
}

export class APITimeoutError extends APIConnectionError {
  override name = 'APITimeoutError';
  constructor(timeoutMs: number) {
    super(`The request timed out after ${timeoutMs} ms.`);
  }
}

export type WebhookVerificationErrorCode =
  | 'malformed_header'
  | 'no_matching_signature'
  | 'timestamp_outside_tolerance'
  | 'invalid_payload';

export class WebhookVerificationError extends AutoDMError {
  override name = 'WebhookVerificationError';
  readonly code: WebhookVerificationErrorCode;
  constructor(code: WebhookVerificationErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

function intHeader(headers: Headers, name: string): number | null {
  const raw = headers.get(name);
  if (raw === null || raw.trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function parseRateLimit(headers: Headers): RateLimitInfo {
  return {
    limit: intHeader(headers, 'ratelimit-limit'),
    remaining: intHeader(headers, 'ratelimit-remaining'),
    resetSeconds: intHeader(headers, 'ratelimit-reset'),
  };
}

export function parseRetryAfter(headers: Headers): number | null {
  const raw = headers.get('retry-after');
  if (!raw) return null;
  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return Math.max(0, seconds);
  const date = Date.parse(raw);
  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - Date.now()) / 1000));
}
