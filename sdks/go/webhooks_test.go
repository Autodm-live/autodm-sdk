package autodm

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"reflect"
	"strings"
	"testing"
	"time"
)

type vectorFile struct {
	Secret           string `json:"secret"`
	ToleranceSeconds int    `json:"toleranceSeconds"`
	Cases            []struct {
		Name    string          `json:"name"`
		Payload string          `json:"payload"`
		Header  string          `json:"header"`
		Now     int64           `json:"now"`
		Expect  json.RawMessage `json:"expect"`
	} `json:"cases"`
}

func sign(body string, t int64, secret string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	fmt.Fprintf(mac, "%d.%s", t, body)
	return fmt.Sprintf("t=%d,v1=%s", t, hex.EncodeToString(mac.Sum(nil)))
}

func TestSharedSignatureVectors(t *testing.T) {
	var v vectorFile
	readJSON(t, &v, "fixtures", "webhooks", "signatures.json")
	for _, c := range v.Cases {
		t.Run(c.Name, func(t *testing.T) {
			event, err := VerifyWebhook([]byte(c.Payload), c.Header, v.Secret, &VerifyOptions{
				Tolerance: time.Duration(v.ToleranceSeconds) * time.Second,
				Now:       time.Unix(c.Now, 0),
			})
			if string(c.Expect) == `"ok"` {
				if err != nil {
					t.Fatalf("expected ok, got %v", err)
				}
				var want map[string]any
				_ = json.Unmarshal([]byte(c.Payload), &want)
				if event.ID != want["id"] || event.Type != want["type"] {
					t.Fatalf("got %s %s", event.ID, event.Type)
				}
				return
			}
			var expect struct {
				Error string `json:"error"`
			}
			_ = json.Unmarshal(c.Expect, &expect)
			var verr *WebhookVerificationError
			if !errors.As(err, &verr) || verr.Code != expect.Error {
				t.Fatalf("expected %s, got %v", expect.Error, err)
			}
		})
	}
}

func TestEveryEventFixtureDecodesToItsStruct(t *testing.T) {
	var types []string
	readJSON(t, &types, "fixtures", "webhooks", "events", "index.json")
	for _, eventType := range types {
		t.Run(eventType, func(t *testing.T) {
			var raw map[string]any
			readJSON(t, &raw, "fixtures", "webhooks", "events", eventType+".json")
			body, _ := json.Marshal(raw)
			now := time.Now().Unix()
			event, err := VerifyWebhook(body, sign(string(body), now, "whsec_fixture"), "whsec_fixture", nil)
			if err != nil {
				t.Fatal(err)
			}
			typed, err := event.Decode()
			if err != nil {
				t.Fatal(err)
			}
			var name strings.Builder
			for _, part := range strings.FieldsFunc(eventType, func(r rune) bool { return r == '.' || r == '_' }) {
				if part == "whatsapp" {
					name.WriteString("WhatsApp")
				} else {
					name.WriteString(strings.ToUpper(part[:1]) + part[1:])
				}
			}
			if got := reflect.TypeOf(typed).Name(); got != name.String()+"Event" {
				t.Fatalf("decoded to %s", got)
			}
		})
	}
}

func TestTypeSwitchOnDecodedEvent(t *testing.T) {
	var raw map[string]any
	readJSON(t, &raw, "fixtures", "webhooks", "events", "shop.order.refunded.json")
	body, _ := json.Marshal(raw)
	event, err := VerifyWebhook(body, sign(string(body), time.Now().Unix(), "s"), "s", nil)
	if err != nil {
		t.Fatal(err)
	}
	typed, _ := event.Decode()
	switch e := typed.(type) {
	case ShopOrderRefundedEvent:
		if e.Data.AmountMinor <= 0 || e.Data.Order.Currency == "" {
			t.Fatalf("bad decode: %+v", e.Data)
		}
	default:
		t.Fatalf("unexpected %T", typed)
	}
}

func TestUnknownEventTypeStillVerifies(t *testing.T) {
	body := `{"id":"evt_1","type":"brand.new","createdAt":"2026-12-12T00:00:00Z","data":{"x":1}}`
	event, err := VerifyWebhook([]byte(body), sign(body, time.Now().Unix(), "s"), "s", nil)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := event.Decode(); !errors.Is(err, ErrUnknownEventType) {
		t.Fatalf("expected ErrUnknownEventType, got %v", err)
	}
	if string(event.Data) != `{"x":1}` {
		t.Fatalf("data %s", event.Data)
	}
}

func TestInvalidPayloads(t *testing.T) {
	now := time.Now().Unix()
	for _, body := range []string{"[1]", "", "\xff"} {
		_, err := VerifyWebhook([]byte(body), sign(body, now, "s"), "s", nil)
		var verr *WebhookVerificationError
		if !errors.As(err, &verr) || verr.Code != WebhookInvalidPayload {
			t.Fatalf("%q: got %v", body, err)
		}
	}
	if _, err := VerifyWebhook([]byte("{}"), "t=1,v1=x", "", nil); err == nil {
		t.Fatal("empty secret must fail")
	}
	if _, err := VerifyWebhook([]byte("{}"), "t=99999999999999999999,v1="+strings.Repeat("0", 64), "s", nil); err == nil {
		t.Fatal("overflowing timestamp must fail")
	}
}

func TestClientWebhooks(t *testing.T) {
	var v vectorFile
	readJSON(t, &v, "fixtures", "webhooks", "signatures.json")
	c := v.Cases[0]
	client, err := NewClient(WithAPIKey("k"), WithWebhookSecret(v.Secret))
	if err != nil {
		t.Fatal(err)
	}
	h := http.Header{}
	h.Set("autodm-signature", c.Header)
	event, err := client.Webhooks.Verify([]byte(c.Payload), h, &VerifyOptions{Now: time.Unix(c.Now, 0)})
	if err != nil || event.Type != "contact.created" {
		t.Fatalf("%v %v", event, err)
	}
	t.Setenv("AUTODM_WEBHOOK_SECRET", "")
	noSecret, _ := NewClient(WithAPIKey("k"))
	if _, err := noSecret.Webhooks.Verify([]byte(c.Payload), h, nil); err == nil {
		t.Fatal("expected missing secret error")
	}
}
