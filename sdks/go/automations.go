package autodm

import (
	"context"
	"iter"
	"net/http"
)

// AutomationsService calls the /automations endpoints.
type AutomationsService struct{ client *Client }

// List returns one page of automations.
func (s *AutomationsService) List(ctx context.Context, params *ListParams, opts ...RequestOption) (*AutomationPage, error) {
	p := listParams(params)
	var out AutomationPage
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/automations", query: pageQuery(p.Page, p.Limit), idempotent: true}, &out, opts)
	return &out, err
}

// ListAll yields every automation, fetching pages as you range over it.
func (s *AutomationsService) ListAll(ctx context.Context, params *ListParams, opts ...RequestOption) iter.Seq2[Automation, error] {
	p := listParams(params)
	return paginate(ctx, p.Page, func(ctx context.Context, page int) (*AutomationPage, error) {
		return s.List(ctx, &ListParams{Page: page, Limit: p.Limit}, opts...)
	}, func(r *AutomationPage) ([]Automation, int, int) { return r.Automations, r.Page, r.TotalPages })
}

// Create makes an automation. It is never retried after a server error, so it cannot be created twice.
func (s *AutomationsService) Create(ctx context.Context, params AutomationCreate, opts ...RequestOption) (*Automation, error) {
	var out Automation
	err := s.client.do(ctx, request{method: http.MethodPost, path: "/automations", body: params}, &out, opts)
	return &out, err
}

// Get returns one automation.
func (s *AutomationsService) Get(ctx context.Context, id string, opts ...RequestOption) (*Automation, error) {
	var out Automation
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/automations/" + pathEscape(id), idempotent: true}, &out, opts)
	return &out, err
}

// Pause sets the automation's status to DISABLED.
func (s *AutomationsService) Pause(ctx context.Context, id string, opts ...RequestOption) (*Automation, error) {
	var out Automation
	err := s.client.do(ctx, request{method: http.MethodPost, path: "/automations/" + pathEscape(id) + "/pause", idempotent: true}, &out, opts)
	return &out, err
}

// Resume sets the automation's status back to ACTIVE.
func (s *AutomationsService) Resume(ctx context.Context, id string, opts ...RequestOption) (*Automation, error) {
	var out Automation
	err := s.client.do(ctx, request{method: http.MethodPost, path: "/automations/" + pathEscape(id) + "/resume", idempotent: true}, &out, opts)
	return &out, err
}

// Stats returns the automation's trigger, sent and failed counts.
func (s *AutomationsService) Stats(ctx context.Context, id string, opts ...RequestOption) (*AutomationStats, error) {
	var out AutomationStats
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/automations/" + pathEscape(id) + "/stats", idempotent: true}, &out, opts)
	return &out, err
}
