package autodm

import (
	"context"
	"errors"
	"os"
	"testing"
)

// TestLiveContract calls the real API with a read-only key. Run with AUTODM_LIVE_API_KEY set.
// Strict decoding happens through the generated structs; the shared JSON Schema check runs in the other SDKs.
func TestLiveContract(t *testing.T) {
	key := os.Getenv("AUTODM_LIVE_API_KEY")
	if key == "" {
		t.Skip("AUTODM_LIVE_API_KEY is not set")
	}
	opts := []Option{WithAPIKey(key), WithMaxRetries(3)}
	if base := os.Getenv("AUTODM_LIVE_BASE_URL"); base != "" {
		opts = append(opts, WithBaseURL(base))
	}
	c, err := NewClient(opts...)
	if err != nil {
		t.Fatal(err)
	}
	ctx := context.Background()

	automations, err := c.Automations.List(ctx, &ListParams{Limit: 5})
	if err != nil {
		t.Fatal(err)
	}
	if len(automations.Automations) > 0 {
		id := automations.Automations[0].ID.String()
		if _, err := c.Automations.Get(ctx, id); err != nil {
			t.Fatal(err)
		}
		if _, err := c.Automations.Stats(ctx, id); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := c.Templates.List(ctx, &ListParams{Limit: 5}); err != nil {
		t.Fatal(err)
	}
	accounts, err := c.WhatsApp.Accounts.List(ctx)
	if err != nil && !errors.Is(err, ErrPermissionDenied) {
		t.Fatal(err)
	}
	if err == nil && len(accounts) > 0 && accounts[0].ID != nil {
		accountID := accounts[0].ID.String()
		if _, err := c.WhatsApp.Templates.List(ctx, accountID); err != nil {
			t.Fatal(err)
		}
		if _, err := c.WhatsApp.Contacts.List(ctx, WhatsAppContactListParams{AccountID: accountID, Limit: 5}); err != nil {
			t.Fatal(err)
		}
		if _, err := c.WhatsApp.Messages.List(ctx, WhatsAppMessageListParams{AccountID: accountID, Limit: 5}); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := c.Automations.Get(ctx, "00000000-0000-4000-8000-000000000000"); !errors.Is(err, ErrNotFound) {
		t.Fatalf("expected ErrNotFound, got %v", err)
	}
	bad, _ := NewClient(append(opts, WithAPIKey("adpk_invalid"), WithMaxRetries(0))...)
	if _, err := bad.Automations.List(ctx, nil); !errors.Is(err, ErrAuthentication) {
		t.Fatalf("expected ErrAuthentication, got %v", err)
	}
}
