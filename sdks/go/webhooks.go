package autodm

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"
)

// Webhook header names.
const (
	SignatureHeader = "AutoDM-Signature"
	EventHeader     = "AutoDM-Event"
	DeliveryHeader  = "AutoDM-Delivery"
)

// DefaultWebhookTolerance is how far the signed timestamp may be from now.
const DefaultWebhookTolerance = 300 * time.Second

var hexSHA256 = regexp.MustCompile(`^[0-9a-f]{64}$`)

// Event is a verified webhook delivery. Decode turns it into its typed struct.
type Event struct {
	// ID is the same on every retry of a delivery, so you can skip repeats.
	ID        string          `json:"id"`
	Type      string          `json:"type"`
	CreatedAt string          `json:"createdAt"`
	Test      bool            `json:"test,omitempty"`
	Data      json.RawMessage `json:"data"`
	// Raw is the whole signed body.
	Raw json.RawMessage `json:"-"`
}

// Decode returns the typed event, such as LeadCapturedEvent or ShopOrderPaidEvent, for a type switch.
// For an event type this SDK version does not know yet it returns ErrUnknownEventType; Data and Raw still work.
func (e *Event) Decode() (any, error) {
	var union WebhookEvent
	if err := union.UnmarshalJSON(e.Raw); err != nil {
		return nil, err
	}
	value, err := union.ValueByDiscriminator()
	if err != nil {
		if strings.Contains(err.Error(), "unknown discriminator value") {
			return nil, fmt.Errorf("%w: %s", ErrUnknownEventType, e.Type)
		}
		return nil, err
	}
	return value, nil
}

// VerifyOptions tunes VerifyWebhook. The zero value uses DefaultWebhookTolerance and the current time.
type VerifyOptions struct {
	Tolerance time.Duration
	Now       time.Time
}

// VerifyWebhook checks the AutoDM-Signature header against the raw request body and returns the event.
// Pass the body exactly as received: decoding and re-encoding the JSON changes the bytes and fails the check.
func VerifyWebhook(payload []byte, signature, secret string, opts *VerifyOptions) (*Event, error) {
	if secret == "" {
		return nil, errors.New("autodm: a webhook secret is required")
	}
	timestamp, signatures, err := parseSignatureHeader(signature)
	if err != nil {
		return nil, err
	}

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(strconv.FormatInt(timestamp, 10) + "."))
	mac.Write(payload)
	expected := mac.Sum(nil)
	matched := false
	for _, candidate := range signatures {
		if !hexSHA256.MatchString(candidate) {
			continue
		}
		decoded, _ := hex.DecodeString(candidate)
		if hmac.Equal(decoded, expected) {
			matched = true
		}
	}
	if !matched {
		return nil, &WebhookVerificationError{Code: WebhookNoMatchingSignature, Message: "no signature matches the payload and secret"}
	}

	tolerance, now := DefaultWebhookTolerance, time.Now()
	if opts != nil {
		if opts.Tolerance > 0 {
			tolerance = opts.Tolerance
		}
		if !opts.Now.IsZero() {
			now = opts.Now
		}
	}
	if math.Abs(float64(now.Unix()-timestamp)) > tolerance.Seconds() {
		return nil, &WebhookVerificationError{
			Code:    WebhookTimestampOutsideTolerance,
			Message: fmt.Sprintf("the signature timestamp is more than %s from now", tolerance),
		}
	}

	trimmed := bytes.TrimSpace(payload)
	var event Event
	if !utf8.Valid(payload) || len(trimmed) == 0 || trimmed[0] != '{' || json.Unmarshal(payload, &event) != nil {
		return nil, &WebhookVerificationError{Code: WebhookInvalidPayload, Message: "the signed payload is not a JSON object"}
	}
	event.Raw = json.RawMessage(append([]byte(nil), payload...))
	return &event, nil
}

func parseSignatureHeader(header string) (int64, []string, error) {
	var timestamp int64 = -1
	var signatures []string
	for _, part := range strings.Split(header, ",") {
		key, value, ok := strings.Cut(part, "=")
		key, value = strings.TrimSpace(key), strings.TrimSpace(value)
		if !ok || key == "" {
			continue
		}
		switch key {
		case "t":
			timestamp = -1
			if value != "" && strings.Trim(value, "0123456789") == "" {
				if n, err := strconv.ParseInt(value, 10, 64); err == nil {
					timestamp = n
				}
			}
		case "v1":
			signatures = append(signatures, value)
		}
	}
	if timestamp < 0 || len(signatures) == 0 {
		return 0, nil, &WebhookVerificationError{Code: WebhookMalformedHeader, Message: "the AutoDM-Signature header is missing or malformed"}
	}
	return timestamp, signatures, nil
}

// Webhooks verifies deliveries with the client's webhook secret.
type Webhooks struct{ secret string }

// Verify verifies a delivery using the AutoDM-Signature header from h.
func (w *Webhooks) Verify(payload []byte, h http.Header, opts *VerifyOptions) (*Event, error) {
	if w == nil || w.secret == "" {
		return nil, errors.New("autodm: no webhook secret; use WithWebhookSecret or set AUTODM_WEBHOOK_SECRET")
	}
	return VerifyWebhook(payload, h.Get(SignatureHeader), w.secret, opts)
}
