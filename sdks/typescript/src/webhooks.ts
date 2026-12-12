import { WebhookVerificationError } from './core/errors';
import type { WebhookEvent } from './types';

export const WEBHOOK_HEADERS = {
  signature: 'autodm-signature',
  event: 'autodm-event',
  delivery: 'autodm-delivery',
} as const;

export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

export type WebhookPayload = string | Uint8Array | ArrayBuffer;
export type WebhookHeaders = Headers | Record<string, string | string[] | undefined>;

export interface VerifyWebhookOptions {
  /** How old (or far in the future) the signed timestamp may be. Default 300 seconds. */
  toleranceSeconds?: number;
  /** Current time in unix seconds, for tests */
  now?: number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const HEX_SHA256 = /^[0-9a-f]{64}$/;

/**
 * Checks the AutoDM-Signature header against the raw request body and returns the parsed event.
 * Pass the body exactly as received: parsing and re-serialising JSON changes the bytes and fails the check.
 */
export async function verifyWebhook(
  payload: WebhookPayload,
  signature: string | null | undefined,
  secret: string,
  options: VerifyWebhookOptions = {},
): Promise<WebhookEvent> {
  if (!secret) throw new TypeError('A webhook secret is required.');
  const { timestamp, signatures } = parseSignatureHeader(signature);
  const body = toBytes(payload);

  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'verify',
  ]);
  const signed = concat(encoder.encode(`${timestamp}.`), body);
  let matched = false;
  for (const candidate of signatures) {
    if (!HEX_SHA256.test(candidate)) continue;
    if (await crypto.subtle.verify('HMAC', key, hexToBytes(candidate), signed)) matched = true;
  }
  if (!matched) {
    throw new WebhookVerificationError('no_matching_signature', 'No signature matches the payload and secret.');
  }

  const tolerance = options.toleranceSeconds ?? DEFAULT_WEBHOOK_TOLERANCE_SECONDS;
  const now = options.now ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > tolerance) {
    throw new WebhookVerificationError(
      'timestamp_outside_tolerance',
      `The signature timestamp is more than ${tolerance} seconds from now.`,
    );
  }

  try {
    return JSON.parse(decoder.decode(body)) as WebhookEvent;
  } catch {
    throw new WebhookVerificationError('invalid_payload', 'The signed payload is not valid JSON.');
  }
}

/** Reads the signature header from a Fetch Headers object or a Node.js headers record */
export function signatureFromHeaders(headers: WebhookHeaders): string | undefined {
  if (typeof (headers as Headers).get === 'function')
    return (headers as Headers).get(WEBHOOK_HEADERS.signature) ?? undefined;
  for (const [name, value] of Object.entries(headers)) {
    if (name.toLowerCase() === WEBHOOK_HEADERS.signature) return Array.isArray(value) ? value[0] : value;
  }
  return undefined;
}

function parseSignatureHeader(header: string | null | undefined): { timestamp: number; signatures: string[] } {
  let timestamp: number | null = null;
  const signatures: string[] = [];
  for (const part of (header ?? '').split(',')) {
    const index = part.indexOf('=');
    if (index < 1) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key === 't') timestamp = /^\d+$/.test(value) ? Number(value) : null;
    else if (key === 'v1') signatures.push(value);
  }
  if (timestamp === null || signatures.length === 0) {
    throw new WebhookVerificationError('malformed_header', 'The AutoDM-Signature header is missing or malformed.');
  }
  return { timestamp, signatures };
}

function toBytes(payload: WebhookPayload): Uint8Array {
  if (typeof payload === 'string') return encoder.encode(payload);
  return payload instanceof Uint8Array ? payload : new Uint8Array(payload);
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export class Webhooks {
  constructor(private readonly secret: string | undefined) {}

  /**
   * Verifies a delivery and returns the typed event. `headers` can be the request's Headers,
   * a Node.js headers object, or the AutoDM-Signature value itself.
   */
  verify(
    payload: WebhookPayload,
    headers: WebhookHeaders | string | null | undefined,
    options: VerifyWebhookOptions & { secret?: string } = {},
  ): Promise<WebhookEvent> {
    const secret = options.secret ?? this.secret;
    if (!secret) {
      throw new TypeError('Pass a webhook secret, set webhookSecret on the client, or set AUTODM_WEBHOOK_SECRET.');
    }
    const signature = typeof headers === 'string' || headers == null ? headers : signatureFromHeaders(headers);
    return verifyWebhook(payload, signature, secret, options);
  }
}
