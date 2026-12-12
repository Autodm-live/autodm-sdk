import { AutoDMError } from './core/errors';
import { HttpClient } from './core/http';
import { Automations } from './resources/automations';
import { Templates } from './resources/templates';
import { WhatsApp } from './resources/whatsapp';
import { Webhooks } from './webhooks';

export const DEFAULT_BASE_URL = 'https://api.autodm.live/public/v1';

export interface ClientOptions {
  /** API key from Developer settings. Defaults to the AUTODM_API_KEY environment variable. */
  apiKey?: string;
  /** Defaults to AUTODM_BASE_URL, then https://api.autodm.live/public/v1 */
  baseURL?: string;
  /** Per-request timeout in milliseconds. Default 60000. */
  timeout?: number;
  /** Retries for connection errors, 408, 429 and 5xx responses. Default 2. */
  maxRetries?: number;
  /** Secret (whsec_...) used by client.webhooks.verify. Defaults to AUTODM_WEBHOOK_SECRET. */
  webhookSecret?: string;
  /** Custom fetch, for proxies or tests */
  fetch?: typeof fetch;
  /** Headers sent with every request */
  defaultHeaders?: Record<string, string>;
}

function env(name: string): string | undefined {
  const process = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return process?.env?.[name]?.trim() || undefined;
}

export class AutoDM {
  readonly automations: Automations;
  readonly templates: Templates;
  readonly whatsapp: WhatsApp;
  readonly webhooks: Webhooks;

  constructor(options: ClientOptions = {}) {
    const apiKey = options.apiKey ?? env('AUTODM_API_KEY');
    if (!apiKey) {
      throw new AutoDMError('Missing API key. Pass { apiKey } or set the AUTODM_API_KEY environment variable.');
    }
    const fetchImpl = options.fetch ?? globalThis.fetch;
    if (!fetchImpl) throw new AutoDMError('No fetch implementation found. Pass { fetch } to the client.');

    const http = new HttpClient({
      apiKey,
      baseURL: options.baseURL ?? env('AUTODM_BASE_URL') ?? DEFAULT_BASE_URL,
      timeout: options.timeout ?? 60_000,
      maxRetries: options.maxRetries ?? 2,
      fetch: fetchImpl.bind(globalThis),
      defaultHeaders: options.defaultHeaders ?? {},
    });
    this.automations = new Automations(http);
    this.templates = new Templates(http);
    this.whatsapp = new WhatsApp(http);
    this.webhooks = new Webhooks(options.webhookSecret ?? env('AUTODM_WEBHOOK_SECRET'));
  }
}
