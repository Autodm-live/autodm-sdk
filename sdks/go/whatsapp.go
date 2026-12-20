package autodm

import (
	"context"
	"crypto/rand"
	"fmt"
	"iter"
	"net/http"
	"net/url"
)

// WhatsAppService groups the /whatsapp endpoints. They need a plan with WhatsApp.
type WhatsAppService struct {
	Accounts  *WhatsAppAccountsService
	Templates *WhatsAppTemplatesService
	Flows     *WhatsAppFlowsService
	Contacts  *WhatsAppContactsService
	Messages  *WhatsAppMessagesService
}

// WhatsAppContactPage is one page of contacts.
type WhatsAppContactPage struct {
	Contacts   []WhatsAppContact `json:"contacts"`
	Total      int               `json:"total"`
	Page       int               `json:"page"`
	Limit      int               `json:"limit"`
	TotalPages int               `json:"totalPages"`
}

// WhatsAppMessagePage is one page of messages sent with the API, newest first.
type WhatsAppMessagePage struct {
	Messages   []WhatsAppMessage `json:"messages"`
	Total      int               `json:"total"`
	Page       int               `json:"page"`
	Limit      int               `json:"limit"`
	TotalPages int               `json:"totalPages"`
}

// WhatsAppAccountsService lists connected numbers.
type WhatsAppAccountsService struct{ client *Client }

// List returns the connected WhatsApp numbers. Use an ID as AccountID elsewhere.
func (s *WhatsAppAccountsService) List(ctx context.Context, opts ...RequestOption) ([]WhatsAppAccount, error) {
	var out struct {
		Accounts []WhatsAppAccount `json:"accounts"`
	}
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/whatsapp/accounts", idempotent: true}, &out, opts)
	return out.Accounts, err
}

// WhatsAppTemplatesService lists approved templates.
type WhatsAppTemplatesService struct{ client *Client }

// List returns one number's templates, with their variables in order.
func (s *WhatsAppTemplatesService) List(ctx context.Context, accountID string, opts ...RequestOption) ([]WhatsAppTemplate, error) {
	var out struct {
		Templates []WhatsAppTemplate `json:"templates"`
	}
	q := url.Values{"accountId": {accountID}}
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/whatsapp/templates", query: q, idempotent: true}, &out, opts)
	return out.Templates, err
}

// WhatsAppFlowsService lists published native Flows.
type WhatsAppFlowsService struct{ client *Client }

// List returns one number's published native Flows.
func (s *WhatsAppFlowsService) List(ctx context.Context, accountID string, opts ...RequestOption) ([]WhatsAppFlow, error) {
	var out struct {
		Flows []WhatsAppFlow `json:"flows"`
	}
	q := url.Values{"accountId": {accountID}}
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/whatsapp/flows", query: q, idempotent: true}, &out, opts)
	return out.Flows, err
}

// WhatsAppContactListParams filters contacts. AccountID is required; empty strings and zeros are left out.
type WhatsAppContactListParams struct {
	AccountID string
	Search    string
	Tag       string
	Consent   string
	Page      int
	Limit     int
}

func (p WhatsAppContactListParams) query() url.Values {
	q := pageQuery(p.Page, p.Limit)
	q.Set("accountId", p.AccountID)
	setIf(q, "search", p.Search)
	setIf(q, "tag", p.Tag)
	setIf(q, "consent", p.Consent)
	return q
}

// WhatsAppContactsService manages contacts and their marketing consent.
type WhatsAppContactsService struct{ client *Client }

// List returns one page of contacts.
func (s *WhatsAppContactsService) List(ctx context.Context, params WhatsAppContactListParams, opts ...RequestOption) (*WhatsAppContactPage, error) {
	var out WhatsAppContactPage
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/whatsapp/contacts", query: params.query(), idempotent: true}, &out, opts)
	return &out, err
}

// ListAll yields every matching contact, fetching pages as you range over it.
func (s *WhatsAppContactsService) ListAll(ctx context.Context, params WhatsAppContactListParams, opts ...RequestOption) iter.Seq2[WhatsAppContact, error] {
	return paginate(ctx, params.Page, func(ctx context.Context, page int) (*WhatsAppContactPage, error) {
		next := params
		next.Page = page
		return s.List(ctx, next, opts...)
	}, func(r *WhatsAppContactPage) ([]WhatsAppContact, int, int) { return r.Contacts, r.Page, r.TotalPages })
}

// Create adds a contact. It is never retried after a server error, so it cannot be added twice.
func (s *WhatsAppContactsService) Create(ctx context.Context, params WhatsAppContactCreate, opts ...RequestOption) (*WhatsAppContact, error) {
	var out WhatsAppContact
	err := s.client.do(ctx, request{method: http.MethodPost, path: "/whatsapp/contacts", body: params}, &out, opts)
	return &out, err
}

// Get returns one contact.
func (s *WhatsAppContactsService) Get(ctx context.Context, id string, opts ...RequestOption) (*WhatsAppContact, error) {
	var out WhatsAppContact
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/whatsapp/contacts/" + pathEscape(id), idempotent: true}, &out, opts)
	return &out, err
}

// Update changes a contact. Tags and CustomFields replace the stored values as a whole.
func (s *WhatsAppContactsService) Update(ctx context.Context, id string, params WhatsAppContactUpdate, opts ...RequestOption) (*WhatsAppContact, error) {
	var out WhatsAppContact
	err := s.client.do(ctx, request{method: http.MethodPatch, path: "/whatsapp/contacts/" + pathEscape(id), body: params, idempotent: true}, &out, opts)
	return &out, err
}

// Delete removes a contact. It reports whether the API deleted it.
func (s *WhatsAppContactsService) Delete(ctx context.Context, id string, opts ...RequestOption) (bool, error) {
	var out struct {
		Deleted bool `json:"deleted"`
	}
	err := s.client.do(ctx, request{method: http.MethodDelete, path: "/whatsapp/contacts/" + pathEscape(id), idempotent: true}, &out, opts)
	return out.Deleted, err
}

// WhatsAppMessageListParams filters messages. Empty strings and zeros are left out.
type WhatsAppMessageListParams struct {
	AccountID string
	Status    string
	Page      int
	Limit     int
}

func (p WhatsAppMessageListParams) query() url.Values {
	q := pageQuery(p.Page, p.Limit)
	setIf(q, "accountId", p.AccountID)
	setIf(q, "status", p.Status)
	return q
}

// WhatsAppMessagesService sends messages and reads their delivery status.
type WhatsAppMessagesService struct{ client *Client }

// Send sends a template, text, product or Flow message. When IdempotencyKey is empty a random one is set,
// and every retry reuses it, so the person never gets the message twice.
func (s *WhatsAppMessagesService) Send(ctx context.Context, params WhatsAppMessageSend, opts ...RequestOption) (*WhatsAppMessage, error) {
	if params.IdempotencyKey == nil || *params.IdempotencyKey == "" {
		key := newUUID()
		params.IdempotencyKey = &key
	}
	var out WhatsAppMessage
	err := s.client.do(ctx, request{method: http.MethodPost, path: "/whatsapp/messages", body: params, idempotent: true}, &out, opts)
	return &out, err
}

// List returns one page of messages sent with the API.
func (s *WhatsAppMessagesService) List(ctx context.Context, params WhatsAppMessageListParams, opts ...RequestOption) (*WhatsAppMessagePage, error) {
	var out WhatsAppMessagePage
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/whatsapp/messages", query: params.query(), idempotent: true}, &out, opts)
	return &out, err
}

// ListAll yields every matching message, fetching pages as you range over it.
func (s *WhatsAppMessagesService) ListAll(ctx context.Context, params WhatsAppMessageListParams, opts ...RequestOption) iter.Seq2[WhatsAppMessage, error] {
	return paginate(ctx, params.Page, func(ctx context.Context, page int) (*WhatsAppMessagePage, error) {
		next := params
		next.Page = page
		return s.List(ctx, next, opts...)
	}, func(r *WhatsAppMessagePage) ([]WhatsAppMessage, int, int) { return r.Messages, r.Page, r.TotalPages })
}

// Get returns one message and its delivery status.
func (s *WhatsAppMessagesService) Get(ctx context.Context, id string, opts ...RequestOption) (*WhatsAppMessage, error) {
	var out WhatsAppMessage
	err := s.client.do(ctx, request{method: http.MethodGet, path: "/whatsapp/messages/" + pathEscape(id), idempotent: true}, &out, opts)
	return &out, err
}

func setIf(q url.Values, key, value string) {
	if value != "" {
		q.Set(key, value)
	}
}

func newUUID() string {
	var b [16]byte
	_, _ = rand.Read(b[:])
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:16])
}
