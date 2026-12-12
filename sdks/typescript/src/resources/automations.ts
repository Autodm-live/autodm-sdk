import { encodePath, type HttpClient, type RequestOptions } from '../core/http';
import { paginate } from '../core/pagination';
import type { Automation, AutomationCreateParams, AutomationPage, AutomationStats, PageParams } from '../types';

export class Automations {
  constructor(private readonly http: HttpClient) {}

  /** One page of automations, newest first */
  list(params: PageParams = {}, options?: RequestOptions): Promise<AutomationPage> {
    return this.http.request({ method: 'GET', path: '/automations', query: params, idempotent: true }, options);
  }

  /** Every automation, fetching pages as you iterate */
  listAll(params: PageParams = {}, options?: RequestOptions): AsyncGenerator<Automation, void, undefined> {
    return paginate(
      (page) => this.list({ ...params, page }, options),
      (result) => result.automations,
      params.page ?? 1,
    );
  }

  create(params: AutomationCreateParams, options?: RequestOptions): Promise<Automation> {
    return this.http.request({ method: 'POST', path: '/automations', body: params, idempotent: false }, options);
  }

  retrieve(id: string, options?: RequestOptions): Promise<Automation> {
    return this.http.request({ method: 'GET', path: `/automations/${encodePath(id)}`, idempotent: true }, options);
  }

  pause(id: string, options?: RequestOptions): Promise<Automation> {
    return this.http.request(
      { method: 'POST', path: `/automations/${encodePath(id)}/pause`, idempotent: true },
      options,
    );
  }

  resume(id: string, options?: RequestOptions): Promise<Automation> {
    return this.http.request(
      { method: 'POST', path: `/automations/${encodePath(id)}/resume`, idempotent: true },
      options,
    );
  }

  stats(id: string, options?: RequestOptions): Promise<AutomationStats> {
    return this.http.request(
      { method: 'GET', path: `/automations/${encodePath(id)}/stats`, idempotent: true },
      options,
    );
  }
}
