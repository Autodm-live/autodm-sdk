import { encodePath, type HttpClient, type RequestOptions } from '../core/http';
import { paginate } from '../core/pagination';
import type { PageParams, Template, TemplateCreateParams, TemplatePage } from '../types';

export class Templates {
  constructor(private readonly http: HttpClient) {}

  list(params: PageParams = {}, options?: RequestOptions): Promise<TemplatePage> {
    return this.http.request({ method: 'GET', path: '/templates', query: params, idempotent: true }, options);
  }

  listAll(params: PageParams = {}, options?: RequestOptions): AsyncGenerator<Template, void, undefined> {
    return paginate(
      (page) => this.list({ ...params, page }, options),
      (result) => result.templates,
      params.page ?? 1,
    );
  }

  create(params: TemplateCreateParams, options?: RequestOptions): Promise<Template> {
    return this.http.request({ method: 'POST', path: '/templates', body: params, idempotent: false }, options);
  }

  retrieve(id: string, options?: RequestOptions): Promise<Template> {
    return this.http.request({ method: 'GET', path: `/templates/${encodePath(id)}`, idempotent: true }, options);
  }
}
