package autodm

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"testing"
	"time"
)

func TestSleepContext(t *testing.T) {
	if err := sleepContext(context.Background(), time.Millisecond); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if err := sleepContext(ctx, time.Hour); !errors.Is(err, context.Canceled) {
		t.Fatalf("got %v", err)
	}
}

func TestCustomHTTPClientAndErrorStrings(t *testing.T) {
	api := newFakeAPI(t, reply{status: 200, body: `not json`, header: map[string]string{"Content-Type": "application/json"}})
	c := api.client(t, WithHTTPClient(&http.Client{Timeout: 5 * time.Second}))
	_, err := c.Automations.Get(context.Background(), "x")
	if err == nil || !strings.Contains(err.Error(), "could not decode") {
		t.Fatalf("got %v", err)
	}
	verr := &WebhookVerificationError{Code: WebhookMalformedHeader, Message: "bad"}
	if verr.Error() != "autodm: bad" {
		t.Fatal(verr.Error())
	}
}
