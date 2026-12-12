package autodm

import (
	"context"
	"iter"
	"net/http"
)

// TemplatesService calls the /templates endpoints.
type TemplatesService struct{ client *Client }

// List returns one page of message templates.
func (s *TemplatesService) List(ctx context.Context, params *ListParams, opts ...RequestOption) (*TemplatePage, error) {
	p := listParams(params)
	var out TemplatePage
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/templates", query: pageQuery(p.Page, p.Limit), idempotent: true}, &out, opts)
	return &out, err
}

// ListAll yields every template, fetching pages as you range over it.
func (s *TemplatesService) ListAll(ctx context.Context, params *ListParams, opts ...RequestOption) iter.Seq2[Template, error] {
	p := listParams(params)
	return paginate(ctx, p.Page, func(ctx context.Context, page int) (*TemplatePage, error) {
		return s.List(ctx, &ListParams{Page: page, Limit: p.Limit}, opts...)
	}, func(r *TemplatePage) ([]Template, int, int) { return r.Templates, r.Page, r.TotalPages })
}

// Create makes a template. It is never retried after a server error, so it cannot be created twice.
func (s *TemplatesService) Create(ctx context.Context, params TemplateCreate, opts ...RequestOption) (*Template, error) {
	var out Template
	err := s.client.do(ctx, request{method: http.MethodPost, path: "/templates", body: params}, &out, opts)
	return &out, err
}

// Get returns one template.
func (s *TemplatesService) Get(ctx context.Context, id string, opts ...RequestOption) (*Template, error) {
	var out Template
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/templates/" + pathEscape(id), idempotent: true}, &out, opts)
	return &out, err
}
