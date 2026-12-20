package autodm

import (
	"context"
	"net/url"
	"sort"
	"testing"
)

func TestEveryOperationInTheSpecHasAMethod(t *testing.T) {
	var spec struct {
		Paths map[string]map[string]struct {
			OperationID string `json:"operationId"`
		} `json:"paths"`
	}
	readJSON(t, &spec, "spec", "openapi.json")
	expected := map[string]bool{}
	for path, ops := range spec.Paths {
		for method, op := range ops {
			if op.OperationID != "getOpenApi" {
				expected[upper(method)+" "+path] = true
			}
		}
	}

	api := newFakeAPI(t, reply{status: 200, body: `{"accounts":[],"templates":[],"flows":[],"contacts":[],"messages":[],"automations":[],"page":1,"totalPages":1}`})
	c := api.client(t)
	ctx, id := context.Background(), "{id}"
	calls := []func() error{
		func() error { _, err := c.Automations.List(ctx, nil); return err },
		func() error { _, err := c.Automations.Create(ctx, AutomationCreate{}); return err },
		func() error { _, err := c.Automations.Get(ctx, id); return err },
		func() error { _, err := c.Automations.Pause(ctx, id); return err },
		func() error { _, err := c.Automations.Resume(ctx, id); return err },
		func() error { _, err := c.Automations.Stats(ctx, id); return err },
		func() error { _, err := c.Templates.List(ctx, nil); return err },
		func() error { _, err := c.Templates.Create(ctx, TemplateCreate{}); return err },
		func() error { _, err := c.Templates.Get(ctx, id); return err },
		func() error { _, err := c.WhatsApp.Accounts.List(ctx); return err },
		func() error { _, err := c.WhatsApp.Templates.List(ctx, "a"); return err },
		func() error { _, err := c.WhatsApp.Flows.List(ctx, "a"); return err },
		func() error {
			_, err := c.WhatsApp.Contacts.List(ctx, WhatsAppContactListParams{AccountID: "a"})
			return err
		},
		func() error { _, err := c.WhatsApp.Contacts.Create(ctx, WhatsAppContactCreate{}); return err },
		func() error { _, err := c.WhatsApp.Contacts.Get(ctx, id); return err },
		func() error { _, err := c.WhatsApp.Contacts.Update(ctx, id, WhatsAppContactUpdate{}); return err },
		func() error { _, err := c.WhatsApp.Contacts.Delete(ctx, id); return err },
		func() error { _, err := c.WhatsApp.Messages.Send(ctx, WhatsAppMessageSend{}); return err },
		func() error { _, err := c.WhatsApp.Messages.List(ctx, WhatsAppMessageListParams{}); return err },
		func() error { _, err := c.WhatsApp.Messages.Get(ctx, id); return err },
	}
	for _, call := range calls {
		if err := call(); err != nil {
			t.Fatal(err)
		}
	}
	got := map[string]bool{}
	for _, call := range api.recordedCalls() {
		path, _ := url.PathUnescape(call.Path)
		got[call.Method+" "+path[len("/public/v1"):]] = true
	}
	if a, b := keys(got), keys(expected); !equal(a, b) {
		t.Fatalf("SDK calls:\n%v\nspec operations:\n%v", a, b)
	}
}

func upper(s string) string {
	b := []byte(s)
	for i := range b {
		if b[i] >= 'a' && b[i] <= 'z' {
			b[i] -= 32
		}
	}
	return string(b)
}

func keys(m map[string]bool) []string {
	out := make([]string, 0, len(m))
	for k := range m {
		out = append(out, k)
	}
	sort.Strings(out)
	return out
}

func equal(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}
