// Package autodm is the official Go SDK for the AutoDM public API and webhooks.
//
//	client, err := autodm.NewClient() // reads AUTODM_API_KEY
//	for automation, err := range client.Automations.ListAll(ctx, nil) { ... }
package autodm

import (
	"context"
	"errors"
	"net/http"
	"os"
	"strings"
	"time"
)

// DefaultBaseURL is the production API.
const DefaultBaseURL = "https://api.autodm.live/public/v1"

// Client calls the AutoDM API. It is safe for concurrent use.
type Client struct {
	Automations *AutomationsService
	Templates   *TemplatesService
	WhatsApp    *WhatsAppService
	Webhooks    *Webhooks

	apiKey        string
	baseURL       string
	timeout       time.Duration
	maxRetries    int
	httpClient    *http.Client
	defaultHeader http.Header
	sleep         func(context.Context, time.Duration) error
}

// Option configures a Client.
type Option func(*Client)

// WithAPIKey sets the API key. By default it comes from AUTODM_API_KEY.
func WithAPIKey(key string) Option { return func(c *Client) { c.apiKey = key } }

// WithBaseURL sets the API base URL. By default it comes from AUTODM_BASE_URL, then DefaultBaseURL.
func WithBaseURL(u string) Option { return func(c *Client) { c.baseURL = u } }

// WithTimeout sets the timeout for each attempt. The default is 60 seconds.
func WithTimeout(d time.Duration) Option { return func(c *Client) { c.timeout = d } }

// WithMaxRetries sets how often a failed request is retried. The default is 2.
func WithMaxRetries(n int) Option { return func(c *Client) { c.maxRetries = n } }

// WithHTTPClient sets the HTTP client, for proxies, mTLS or tests.
func WithHTTPClient(h *http.Client) Option { return func(c *Client) { c.httpClient = h } }

// WithHeader adds a header to every request.
func WithHeader(key, value string) Option { return func(c *Client) { c.defaultHeader.Add(key, value) } }

// WithWebhookSecret sets the whsec_ secret used by Client.Webhooks. By default it comes from AUTODM_WEBHOOK_SECRET.
func WithWebhookSecret(secret string) Option {
	return func(c *Client) { c.Webhooks = &Webhooks{secret: secret} }
}

// NewClient returns a client. It fails when no API key is set.
func NewClient(opts ...Option) (*Client, error) {
	c := &Client{
		apiKey:        env("AUTODM_API_KEY"),
		baseURL:       env("AUTODM_BASE_URL"),
		timeout:       60 * time.Second,
		maxRetries:    2,
		httpClient:    &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }},
		defaultHeader: http.Header{},
		sleep:         sleepContext,
		Webhooks:      &Webhooks{secret: env("AUTODM_WEBHOOK_SECRET")},
	}
	for _, opt := range opts {
		opt(c)
	}
	if c.apiKey == "" {
		return nil, errors.New("autodm: missing API key; use WithAPIKey or set AUTODM_API_KEY")
	}
	if c.baseURL == "" {
		c.baseURL = DefaultBaseURL
	}
	c.baseURL = strings.TrimRight(c.baseURL, "/")
	c.Automations = &AutomationsService{client: c}
	c.Templates = &TemplatesService{client: c}
	c.WhatsApp = &WhatsAppService{
		Accounts:  &WhatsAppAccountsService{client: c},
		Templates: &WhatsAppTemplatesService{client: c},
		Flows:     &WhatsAppFlowsService{client: c},
		Contacts:  &WhatsAppContactsService{client: c},
		Messages:  &WhatsAppMessagesService{client: c},
	}
	return c, nil
}

func env(name string) string { return strings.TrimSpace(os.Getenv(name)) }
