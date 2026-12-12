package autodm

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// Errors you can match with errors.Is. An *APIError matches the one for its status code.
var (
	ErrBadRequest          = errors.New("autodm: bad request")
	ErrAuthentication      = errors.New("autodm: authentication failed")
	ErrPermissionDenied    = errors.New("autodm: permission denied")
	ErrNotFound            = errors.New("autodm: not found")
	ErrConflict            = errors.New("autodm: conflict")
	ErrUnprocessableEntity = errors.New("autodm: unprocessable entity")
	ErrRateLimited         = errors.New("autodm: rate limited")
	ErrServer              = errors.New("autodm: server error")
	ErrUnknownEventType    = errors.New("autodm: unknown webhook event type")
)

// RateLimitInfo is read from the RateLimit-* response headers. A field is nil when the header is missing.
type RateLimitInfo struct {
	Limit        *int
	Remaining    *int
	ResetSeconds *int
}

// APIError is returned when the API answers with a status outside 2xx.
type APIError struct {
	StatusCode int
	// Body is the raw response body.
	Body      json.RawMessage
	Header    http.Header
	RateLimit RateLimitInfo
	message   string
}

func (e *APIError) Error() string { return e.message }

// Is lets errors.Is(err, autodm.ErrNotFound) and friends match by status code.
func (e *APIError) Is(target error) bool {
	switch e.StatusCode {
	case http.StatusBadRequest:
		return target == ErrBadRequest
	case http.StatusUnauthorized:
		return target == ErrAuthentication
	case http.StatusForbidden:
		return target == ErrPermissionDenied
	case http.StatusNotFound:
		return target == ErrNotFound
	case http.StatusConflict:
		return target == ErrConflict
	case http.StatusUnprocessableEntity:
		return target == ErrUnprocessableEntity
	case http.StatusTooManyRequests:
		return target == ErrRateLimited
	}
	return e.StatusCode >= 500 && target == ErrServer
}

// RetryAfter returns how long the API asked you to wait, from the Retry-After header.
func (e *APIError) RetryAfter() (time.Duration, bool) { return parseRetryAfter(e.Header) }

func newAPIError(status int, body []byte, header http.Header) *APIError {
	return &APIError{
		StatusCode: status,
		Body:       json.RawMessage(body),
		Header:     header,
		RateLimit:  parseRateLimit(header),
		message:    messageFrom(status, body),
	}
}

func messageFrom(status int, body []byte) string {
	var parsed struct {
		Message json.RawMessage `json:"message"`
	}
	if json.Unmarshal(body, &parsed) == nil && len(parsed.Message) > 0 {
		var list []string
		if json.Unmarshal(parsed.Message, &list) == nil {
			return fmt.Sprintf("%d: %s", status, strings.Join(list, "; "))
		}
		var text string
		if json.Unmarshal(parsed.Message, &text) == nil {
			return fmt.Sprintf("%d: %s", status, text)
		}
	}
	if text := strings.TrimSpace(string(body)); text != "" && !strings.HasPrefix(text, "{") {
		if len(text) > 500 {
			text = text[:500]
		}
		return fmt.Sprintf("%d: %s", status, text)
	}
	return fmt.Sprintf("%d: request failed", status)
}

// ConnectionError is returned when the request never got a response.
type ConnectionError struct{ Err error }

func (e *ConnectionError) Error() string {
	return "autodm: could not connect to the AutoDM API: " + e.Err.Error()
}
func (e *ConnectionError) Unwrap() error { return e.Err }

// TimeoutError is returned when an attempt took longer than the client or request timeout.
type TimeoutError struct{ Timeout time.Duration }

func (e *TimeoutError) Error() string {
	return fmt.Sprintf("autodm: the request timed out after %s", e.Timeout)
}

// DecodeError is returned when a 2xx body is not the JSON this SDK expects. Body holds it as received.
type DecodeError struct {
	Body json.RawMessage
	Err  error
}

func (e *DecodeError) Error() string {
	return "autodm: could not decode the response: " + e.Err.Error()
}
func (e *DecodeError) Unwrap() error { return e.Err }

// Webhook verification error codes, the same in every AutoDM SDK.
const (
	WebhookMalformedHeader           = "malformed_header"
	WebhookNoMatchingSignature       = "no_matching_signature"
	WebhookTimestampOutsideTolerance = "timestamp_outside_tolerance"
	WebhookInvalidPayload            = "invalid_payload"
)

// WebhookVerificationError is returned when a delivery fails verification. Code is one of the Webhook* constants.
type WebhookVerificationError struct {
	Code    string
	Message string
}

func (e *WebhookVerificationError) Error() string { return "autodm: " + e.Message }

func intHeader(h http.Header, name string) *int {
	raw := strings.TrimSpace(h.Get(name))
	if raw == "" {
		return nil
	}
	value, err := strconv.ParseFloat(raw, 64)
	if err != nil {
		return nil
	}
	n := int(value)
	return &n
}

func parseRateLimit(h http.Header) RateLimitInfo {
	return RateLimitInfo{
		Limit:        intHeader(h, "RateLimit-Limit"),
		Remaining:    intHeader(h, "RateLimit-Remaining"),
		ResetSeconds: intHeader(h, "RateLimit-Reset"),
	}
}

func parseRetryAfter(h http.Header) (time.Duration, bool) {
	raw := strings.TrimSpace(h.Get("Retry-After"))
	if raw == "" {
		return 0, false
	}
	if seconds, err := strconv.ParseFloat(raw, 64); err == nil {
		return time.Duration(max(seconds, 0) * float64(time.Second)), true
	}
	if when, err := http.ParseTime(raw); err == nil {
		return max(time.Until(when), 0), true
	}
	return 0, false
}
