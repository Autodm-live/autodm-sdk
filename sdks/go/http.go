package autodm

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"math/rand/v2"
	"net/http"
	"net/url"
	"strconv"
	"time"
)

const maxRetryAfter = 60 * time.Second

var retryableStatus = map[int]bool{408: true, 429: true, 500: true, 502: true, 503: true, 504: true}

// RequestOption changes one request.
type RequestOption func(*requestConfig)

type requestConfig struct {
	timeout    time.Duration
	maxRetries int
	header     http.Header
}

// WithRequestTimeout overrides the client timeout for one request.
func WithRequestTimeout(d time.Duration) RequestOption {
	return func(c *requestConfig) { c.timeout = d }
}

// WithRequestMaxRetries overrides the client retry count for one request.
func WithRequestMaxRetries(n int) RequestOption {
	return func(c *requestConfig) { c.maxRetries = n }
}

// WithRequestHeader adds a header to one request.
func WithRequestHeader(key, value string) RequestOption {
	return func(c *requestConfig) { c.header.Add(key, value) }
}

type request struct {
	method     string
	path       string
	query      url.Values
	body       any
	idempotent bool
}

func (c *Client) do(ctx context.Context, req request, out any, opts []RequestOption) error {
	cfg := requestConfig{timeout: c.timeout, maxRetries: c.maxRetries, header: http.Header{}}
	for _, opt := range opts {
		opt(&cfg)
	}

	var payload []byte
	if req.body != nil {
		var err error
		if payload, err = json.Marshal(req.body); err != nil {
			return err
		}
	}
	target := c.baseURL + req.path
	if encoded := req.query.Encode(); encoded != "" {
		target += "?" + encoded
	}

	for attempt := 0; ; attempt++ {
		status, header, body, err := c.attempt(ctx, req.method, target, payload, attempt, cfg)
		if err != nil {
			if ctx.Err() != nil {
				return ctx.Err()
			}
			if req.idempotent && attempt < cfg.maxRetries {
				if sleepErr := c.sleep(ctx, backoff(attempt)); sleepErr != nil {
					return sleepErr
				}
				continue
			}
			return err
		}
		if status >= 200 && status < 300 {
			if out == nil || len(bytes.TrimSpace(body)) == 0 {
				return nil
			}
			if err := json.Unmarshal(body, out); err != nil {
				return &DecodeError{Body: json.RawMessage(body), Err: err}
			}
			return nil
		}
		retryable := retryableStatus[status] && (req.idempotent || status == http.StatusTooManyRequests)
		if retryable && attempt < cfg.maxRetries {
			wait := backoff(attempt)
			if after, ok := parseRetryAfter(header); ok && after <= maxRetryAfter {
				wait = after
			}
			if sleepErr := c.sleep(ctx, wait); sleepErr != nil {
				return sleepErr
			}
			continue
		}
		return newAPIError(status, body, header)
	}
}

func (c *Client) attempt(ctx context.Context, method, target string, payload []byte, attempt int, cfg requestConfig) (int, http.Header, []byte, error) {
	attemptCtx, cancel := context.WithTimeout(ctx, cfg.timeout)
	defer cancel()

	var reader io.Reader
	if payload != nil {
		reader = bytes.NewReader(payload)
	}
	httpReq, err := http.NewRequestWithContext(attemptCtx, method, target, reader)
	if err != nil {
		return 0, nil, nil, err
	}
	httpReq.Header.Set("Accept", "application/json")
	httpReq.Header.Set("Authorization", "Bearer "+c.apiKey)
	httpReq.Header.Set("User-Agent", "autodm-sdk-go/"+Version)
	httpReq.Header.Set("X-AutoDM-SDK", "go/"+Version)
	httpReq.Header.Set("X-AutoDM-Retry-Count", strconv.Itoa(attempt))
	if payload != nil {
		httpReq.Header.Set("Content-Type", "application/json")
	}
	for _, headers := range []http.Header{c.defaultHeader, cfg.header} {
		for key, values := range headers {
			httpReq.Header[key] = values
		}
	}

	resp, err := c.httpClient.Do(httpReq)
	if err != nil {
		if ctx.Err() == nil && errors.Is(attemptCtx.Err(), context.DeadlineExceeded) {
			return 0, nil, nil, &TimeoutError{Timeout: cfg.timeout}
		}
		return 0, nil, nil, &ConnectionError{Err: err}
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		if ctx.Err() == nil && errors.Is(attemptCtx.Err(), context.DeadlineExceeded) {
			return 0, nil, nil, &TimeoutError{Timeout: cfg.timeout}
		}
		return 0, nil, nil, &ConnectionError{Err: err}
	}
	return resp.StatusCode, resp.Header, body, nil
}

func backoff(attempt int) time.Duration {
	base := min(500*time.Millisecond<<attempt, 8*time.Second)
	return time.Duration(float64(base) * (0.75 + rand.Float64()*0.25)) //nolint:gosec // jitter, not security
}

func sleepContext(ctx context.Context, d time.Duration) error {
	timer := time.NewTimer(d)
	defer timer.Stop()
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-timer.C:
		return nil
	}
}

func pathEscape(id string) string { return url.PathEscape(id) }

func pageQuery(page, limit int) url.Values {
	q := url.Values{}
	if page > 0 {
		q.Set("page", strconv.Itoa(page))
	}
	if limit > 0 {
		q.Set("limit", strconv.Itoa(limit))
	}
	return q
}
