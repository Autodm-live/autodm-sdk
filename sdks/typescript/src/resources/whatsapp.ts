import { encodePath, type HttpClient, type RequestOptions } from '../core/http';
import { paginate } from '../core/pagination';
import type {
  WhatsAppAccount,
  WhatsAppContact,
  WhatsAppContactCreateParams,
  WhatsAppContactListParams,
  WhatsAppContactPage,
  WhatsAppContactUpdateParams,
  WhatsAppFlow,
  WhatsAppFlowListParams,
  WhatsAppMessage,
  WhatsAppMessageListParams,
  WhatsAppMessagePage,
  WhatsAppMessageSendParams,
  WhatsAppTemplate,
  WhatsAppTemplateListParams,
} from '../types';

export class WhatsAppAccounts {
  constructor(private readonly http: HttpClient) {}

  /** Connected WhatsApp numbers */
  async list(options?: RequestOptions): Promise<WhatsAppAccount[]> {
    const result = await this.http.request<{ accounts: WhatsAppAccount[] }>(
      { method: 'GET', path: '/whatsapp/accounts', idempotent: true },
      options,
    );
    return result.accounts;
  }
}

export class WhatsAppTemplates {
  constructor(private readonly http: HttpClient) {}

  /** Approved message templates for one number */
  async list(params: WhatsAppTemplateListParams, options?: RequestOptions): Promise<WhatsAppTemplate[]> {
    const result = await this.http.request<{ templates: WhatsAppTemplate[] }>(
      { method: 'GET', path: '/whatsapp/templates', query: params, idempotent: true },
      options,
    );
    return result.templates;
  }
}

export class WhatsAppFlows {
  constructor(private readonly http: HttpClient) {}

  /** Published native Flows for one number */
  async list(params: WhatsAppFlowListParams, options?: RequestOptions): Promise<WhatsAppFlow[]> {
    const result = await this.http.request<{ flows: WhatsAppFlow[] }>(
      { method: 'GET', path: '/whatsapp/flows', query: params, idempotent: true },
      options,
    );
    return result.flows;
  }
}

export class WhatsAppContacts {
  constructor(private readonly http: HttpClient) {}

  list(params: WhatsAppContactListParams, options?: RequestOptions): Promise<WhatsAppContactPage> {
    return this.http.request({ method: 'GET', path: '/whatsapp/contacts', query: params, idempotent: true }, options);
  }

  listAll(params: WhatsAppContactListParams, options?: RequestOptions): AsyncGenerator<WhatsAppContact> {
    return paginate(
      (page) => this.list({ ...params, page }, options),
      (result) => result.contacts,
      params.page ?? 1,
    );
  }

  create(params: WhatsAppContactCreateParams, options?: RequestOptions): Promise<WhatsAppContact> {
    return this.http.request({ method: 'POST', path: '/whatsapp/contacts', body: params, idempotent: false }, options);
  }

  retrieve(id: string, options?: RequestOptions): Promise<WhatsAppContact> {
    return this.http.request(
      { method: 'GET', path: `/whatsapp/contacts/${encodePath(id)}`, idempotent: true },
      options,
    );
  }

  update(id: string, params: WhatsAppContactUpdateParams, options?: RequestOptions): Promise<WhatsAppContact> {
    return this.http.request(
      { method: 'PATCH', path: `/whatsapp/contacts/${encodePath(id)}`, body: params, idempotent: true },
      options,
    );
  }

  delete(id: string, options?: RequestOptions): Promise<{ deleted?: boolean }> {
    return this.http.request(
      { method: 'DELETE', path: `/whatsapp/contacts/${encodePath(id)}`, idempotent: true },
      options,
    );
  }
}

export class WhatsAppMessages {
  constructor(private readonly http: HttpClient) {}

  /**
   * Sends a template, text, product or Flow message. An idempotencyKey is added when you leave it out,
   * so a retried request never sends the message twice.
   */
  send(params: WhatsAppMessageSendParams, options?: RequestOptions): Promise<WhatsAppMessage> {
    const body = { ...params, idempotencyKey: params.idempotencyKey ?? crypto.randomUUID() };
    return this.http.request({ method: 'POST', path: '/whatsapp/messages', body, idempotent: true }, options);
  }

  list(params: WhatsAppMessageListParams = {}, options?: RequestOptions): Promise<WhatsAppMessagePage> {
    return this.http.request({ method: 'GET', path: '/whatsapp/messages', query: params, idempotent: true }, options);
  }

  listAll(params: WhatsAppMessageListParams = {}, options?: RequestOptions): AsyncGenerator<WhatsAppMessage> {
    return paginate(
      (page) => this.list({ ...params, page }, options),
      (result) => result.messages,
      params.page ?? 1,
    );
  }

  retrieve(id: string, options?: RequestOptions): Promise<WhatsAppMessage> {
    return this.http.request(
      { method: 'GET', path: `/whatsapp/messages/${encodePath(id)}`, idempotent: true },
      options,
    );
  }
}

export class WhatsApp {
  readonly accounts: WhatsAppAccounts;
  readonly templates: WhatsAppTemplates;
  readonly flows: WhatsAppFlows;
  readonly contacts: WhatsAppContacts;
  readonly messages: WhatsAppMessages;

  constructor(http: HttpClient) {
    this.accounts = new WhatsAppAccounts(http);
    this.templates = new WhatsAppTemplates(http);
    this.flows = new WhatsAppFlows(http);
    this.contacts = new WhatsAppContacts(http);
    this.messages = new WhatsAppMessages(http);
  }
}
