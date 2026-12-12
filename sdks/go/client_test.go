package autodm

import (
	"context"
	"errors"
	"net/http"
	"net/url"
	"strings"
	"testing"
	"time"
)

func page(key, items string, number, totalPages int) reply {
	return reply{status: 200, body: `{"` + key + `":` + items + `,"total":3,"page":` + itoa(number) + `,"limit":2,"totalPages":` + itoa(totalPages) + `}`}
}

func itoa(n int) string { return strings.TrimSpace(strings.Repeat(" ", 0) + string(rune('0'+n))) }

func TestRequestShape(t *testing.T) {
	api := newFakeAPI(t, page("automations", "[]", 1, 1))
	c := api.client(t, WithHeader("X-Team", "growth"))
	if _, err := c.Automations.List(context.Background(), &ListParams{Page: 2, Limit: 50}, WithRequestHeader("X-Trace", "1")); err != nil {
		t.Fatal(err)
	}
	call := api.recordedCalls()[0]
	q, _ := url.ParseQuery(call.Query)
	if call.Path != "/public/v1/automations" || q.Get("page") != "2" || q.Get("limit") != "50" {
		t.Fatalf("got %s ?%s", call.Path, call.Query)
	}
	checks := map[string]string{
		"Authorization": "Bearer adpk_test",
		"X-Autodm-Sdk":  "go/" + Version,
		"User-Agent":    "autodm-sdk-go/" + Version,
		"X-Team":        "growth",
		"X-Trace":       "1",
	}
	for k, v := range checks {
		if call.Header.Get(k) != v {
			t.Errorf("%s = %q, want %q", k, call.Header.Get(k), v)
		}
	}
	if call.Header.Get("Content-Type") != "" {
		t.Error("GET must not send Content-Type")
	}
}

func TestPathEscapingAndBody(t *testing.T) {
	api := newFakeAPI(t, reply{status: 200, body: `{}`})
	c := api.client(t)
	name := "Jane"
	if _, err := c.WhatsApp.Contacts.Update(context.Background(), "a/b", WhatsAppContactUpdate{Name: &name}); err != nil {
		t.Fatal(err)
	}
	call := api.recordedCalls()[0]
	if call.Method != http.MethodPatch || call.Path != "/public/v1/whatsapp/contacts/a%2Fb" || call.Body["name"] != "Jane" {
		t.Fatalf("got %+v", call)
	}
	if call.Header.Get("Content-Type") != "application/json" {
		t.Fatal("missing Content-Type")
	}
}

func TestEnvironment(t *testing.T) {
	api := newFakeAPI(t, reply{status: 200, body: `{"accounts":[]}`})
	t.Setenv("AUTODM_API_KEY", "adpk_env")
	t.Setenv("AUTODM_BASE_URL", api.server.URL+"/v1/")
	c, err := NewClient()
	if err != nil {
		t.Fatal(err)
	}
	if _, err := c.WhatsApp.Accounts.List(context.Background()); err != nil {
		t.Fatal(err)
	}
	call := api.recordedCalls()[0]
	if call.Path != "/v1/whatsapp/accounts" || call.Header.Get("Authorization") != "Bearer adpk_env" {
		t.Fatalf("got %+v", call)
	}
	t.Setenv("AUTODM_API_KEY", "")
	if _, err := NewClient(); err == nil || !strings.Contains(err.Error(), "AUTODM_API_KEY") {
		t.Fatalf("expected missing key error, got %v", err)
	}
}

func TestErrorMapping(t *testing.T) {
	cases := []struct {
		status int
		target error
	}{
		{400, ErrBadRequest}, {401, ErrAuthentication}, {403, ErrPermissionDenied}, {404, ErrNotFound},
		{409, ErrConflict}, {422, ErrUnprocessableEntity}, {429, ErrRateLimited}, {500, ErrServer}, {503, ErrServer},
	}
	for _, tc := range cases {
		api := newFakeAPI(t, reply{status: tc.status, body: `{"message":["name is required","bad id"]}`})
		_, err := api.client(t, WithMaxRetries(0)).Automations.Get(context.Background(), "x")
		if !errors.Is(err, tc.target) {
			t.Errorf("%d: errors.Is failed for %v", tc.status, err)
		}
		var apiErr *APIError
		if !errors.As(err, &apiErr) || apiErr.StatusCode != tc.status || apiErr.Error() != itoa3(tc.status)+": name is required; bad id" {
			t.Errorf("%d: got %v", tc.status, err)
		}
	}
	api := newFakeAPI(t, reply{status: 418, body: `{}`})
	_, err := api.client(t).Automations.Get(context.Background(), "x")
	if errors.Is(err, ErrServer) || errors.Is(err, ErrNotFound) {
		t.Fatal("418 must match no sentinel")
	}
}

func itoa3(n int) string {
	return string([]byte{byte('0' + n/100), byte('0' + n/10%10), byte('0' + n%10)})
}

func TestErrorBodies(t *testing.T) {
	cases := map[string]reply{
		"418: teapot":         {status: 418, body: "teapot", header: map[string]string{"Content-Type": "text/plain"}},
		"418: request failed": {status: 418},
		"418: plain":          {status: 418, body: `{"message":"plain"}`},
	}
	for want, r := range cases {
		api := newFakeAPI(t, r)
		_, err := api.client(t).Templates.List(context.Background(), nil)
		if err == nil || err.Error() != want {
			t.Errorf("want %q, got %v", want, err)
		}
	}
	long := strings.Repeat("x", 600)
	api := newFakeAPI(t, reply{status: 418, body: long, header: map[string]string{"Content-Type": "text/plain"}})
	_, err := api.client(t).Templates.List(context.Background(), nil)
	if len(err.Error()) != len("418: ")+500 {
		t.Fatalf("long body not cut: %d", len(err.Error()))
	}
}

func TestRateLimitDetails(t *testing.T) {
	api := newFakeAPI(t, reply{status: 429, body: `{"message":"Too many"}`, header: map[string]string{"Retry-After": "42", "RateLimit-Remaining": "0", "RateLimit-Limit": "60", "RateLimit-Reset": "x"}})
	_, err := api.client(t, WithMaxRetries(0)).Automations.List(context.Background(), nil)
	var apiErr *APIError
	if !errors.As(err, &apiErr) {
		t.Fatal(err)
	}
	after, ok := apiErr.RetryAfter()
	if !ok || after != 42*time.Second || *apiErr.RateLimit.Limit != 60 || *apiErr.RateLimit.Remaining != 0 || apiErr.RateLimit.ResetSeconds != nil {
		t.Fatalf("got %v %v %+v", after, ok, apiErr.RateLimit)
	}
	h := http.Header{}
	h.Set("Retry-After", time.Now().Add(30*time.Second).UTC().Format(http.TimeFormat))
	if d, ok := parseRetryAfter(h); !ok || d < 25*time.Second {
		t.Fatalf("date Retry-After: %v %v", d, ok)
	}
	h.Set("Retry-After", "soon")
	if _, ok := parseRetryAfter(h); ok {
		t.Fatal("junk Retry-After must be ignored")
	}
}

func TestRetriesGetOn503And429(t *testing.T) {
	api := newFakeAPI(t,
		reply{status: 503, body: `{}`, header: map[string]string{"Retry-After": "0"}},
		reply{status: 429, body: `{}`, header: map[string]string{"Retry-After": "0"}},
		reply{status: 200, body: `{"accounts":[]}`},
	)
	if _, err := api.client(t).WhatsApp.Accounts.List(context.Background()); err != nil {
		t.Fatal(err)
	}
	var counts []string
	for _, call := range api.recordedCalls() {
		counts = append(counts, call.Header.Get("X-Autodm-Retry-Count"))
	}
	if strings.Join(counts, ",") != "0,1,2" {
		t.Fatalf("retry counts %v", counts)
	}
}

func TestLongRetryAfterFallsBackToBackoff(t *testing.T) {
	api := newFakeAPI(t, reply{status: 503, body: `{}`, header: map[string]string{"Retry-After": "3600"}}, reply{status: 200, body: `{"accounts":[]}`})
	c := api.client(t)
	var waits []time.Duration
	c.sleep = func(_ context.Context, d time.Duration) error { waits = append(waits, d); return nil }
	if _, err := c.WhatsApp.Accounts.List(context.Background()); err != nil {
		t.Fatal(err)
	}
	if waits[0] <= 0 || waits[0] > 500*time.Millisecond {
		t.Fatalf("wait %v", waits[0])
	}
}

func TestNoRetryForNonIdempotentPost(t *testing.T) {
	api := newFakeAPI(t, reply{status: 500, body: `{}`, header: map[string]string{"Retry-After": "0"}})
	_, err := api.client(t).Automations.Create(context.Background(), AutomationCreate{Name: "x"})
	if !errors.Is(err, ErrServer) || len(api.recordedCalls()) != 1 {
		t.Fatalf("got %v after %d calls", err, len(api.recordedCalls()))
	}
	down, _ := NewClient(WithAPIKey("k"), WithBaseURL("http://127.0.0.1:1"))
	down.sleep = func(context.Context, time.Duration) error { return nil }
	_, err = down.Templates.Create(context.Background(), TemplateCreate{Name: "x"})
	var connErr *ConnectionError
	if !errors.As(err, &connErr) || connErr.Unwrap() == nil || !strings.Contains(err.Error(), "could not connect") {
		t.Fatalf("got %v", err)
	}
}

func TestPostRetriedOn429(t *testing.T) {
	api := newFakeAPI(t, reply{status: 429, body: `{}`, header: map[string]string{"Retry-After": "0"}}, reply{status: 201, body: automationJSON})
	got, err := api.client(t).Automations.Create(context.Background(), AutomationCreate{Name: "x"})
	if err != nil || got.Name != "Free guide" || len(api.recordedCalls()) != 2 {
		t.Fatalf("%v %v", got, err)
	}
}

func TestGetRetriedOnConnectionError(t *testing.T) {
	c, _ := NewClient(WithAPIKey("k"), WithBaseURL("http://127.0.0.1:1"), WithMaxRetries(2))
	attempts := 0
	c.sleep = func(context.Context, time.Duration) error { attempts++; return nil }
	if _, err := c.WhatsApp.Accounts.List(context.Background()); err == nil {
		t.Fatal("expected error")
	}
	if attempts != 2 {
		t.Fatalf("retried %d times", attempts)
	}
}

func TestIdempotencyKeyAddedOnceAndKept(t *testing.T) {
	api := newFakeAPI(t, reply{status: 503, body: `{}`, header: map[string]string{"Retry-After": "0"}}, reply{status: 201, body: `{}`})
	to := "15551234567"
	if _, err := api.client(t).WhatsApp.Messages.Send(context.Background(), WhatsAppMessageSend{To: &to}); err != nil {
		t.Fatal(err)
	}
	calls := api.recordedCalls()
	first, second := calls[0].Body["idempotencyKey"], calls[1].Body["idempotencyKey"]
	if s, _ := first.(string); len(s) != 36 || first != second {
		t.Fatalf("keys %v %v", first, second)
	}
	api2 := newFakeAPI(t, reply{status: 201, body: `{}`})
	own := "order-42"
	if _, err := api2.client(t).WhatsApp.Messages.Send(context.Background(), WhatsAppMessageSend{IdempotencyKey: &own}); err != nil {
		t.Fatal(err)
	}
	if api2.recordedCalls()[0].Body["idempotencyKey"] != "order-42" {
		t.Fatal("caller key was replaced")
	}
}

func TestTimeoutAndCancel(t *testing.T) {
	api := newFakeAPI(t, reply{hang: true})
	_, err := api.client(t, WithTimeout(30*time.Millisecond), WithMaxRetries(0)).Automations.List(context.Background(), nil)
	var timeoutErr *TimeoutError
	if !errors.As(err, &timeoutErr) || !strings.Contains(err.Error(), "timed out") {
		t.Fatalf("got %v", err)
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	_, err = api.client(t).Automations.List(ctx, nil, WithRequestTimeout(time.Second), WithRequestMaxRetries(3))
	if !errors.Is(err, context.Canceled) {
		t.Fatalf("got %v", err)
	}
}

func TestDecodeError(t *testing.T) {
	api := newFakeAPI(t, reply{status: 200, body: `{"automations":"nope"}`})
	_, err := api.client(t).Automations.List(context.Background(), nil)
	var decodeErr *DecodeError
	if !errors.As(err, &decodeErr) || string(decodeErr.Body) != `{"automations":"nope"}` || decodeErr.Unwrap() == nil {
		t.Fatalf("got %v", err)
	}
}

func TestListAllWalksPages(t *testing.T) {
	ctx := context.Background()
	api := newFakeAPI(t, page("automations", "["+automationJSON+","+automationJSON+"]", 1, 2), page("automations", "["+automationJSON+"]", 2, 2))
	n := 0
	for _, err := range api.client(t).Automations.ListAll(ctx, &ListParams{Limit: 2}) {
		if err != nil {
			t.Fatal(err)
		}
		n++
	}
	if n != 3 || len(api.recordedCalls()) != 2 {
		t.Fatalf("got %d items in %d calls", n, len(api.recordedCalls()))
	}

	tpl := `{"id":"5b1d2c3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e","name":"T","format":"TEXT","messages":[]}`
	api2 := newFakeAPI(t, page("templates", "["+tpl+"]", 1, 1))
	for _, err := range api2.client(t).Templates.ListAll(ctx, nil) {
		if err != nil {
			t.Fatal(err)
		}
	}
	api3 := newFakeAPI(t, page("contacts", "[{},{}]", 1, 2), page("contacts", "[{}]", 2, 2))
	count := 0
	for range api3.client(t).WhatsApp.Contacts.ListAll(ctx, WhatsAppContactListParams{AccountID: "a", Tag: "lead", Search: "j", Consent: "GRANTED"}) {
		count++
	}
	q, _ := url.ParseQuery(api3.recordedCalls()[0].Query)
	if count != 3 || q.Get("accountId") != "a" || q.Get("tag") != "lead" || q.Get("consent") != "GRANTED" {
		t.Fatalf("contacts %d %v", count, q)
	}
	api4 := newFakeAPI(t, page("messages", "[{}]", 3, 9), page("messages", "[]", 4, 9))
	count = 0
	for range api4.client(t).WhatsApp.Messages.ListAll(ctx, WhatsAppMessageListParams{Page: 3, Status: "READ"}) {
		count++
	}
	if count != 1 || len(api4.recordedCalls()) != 2 {
		t.Fatalf("messages %d", count)
	}
}

func TestListAllStopsOnErrorAndBreak(t *testing.T) {
	api := newFakeAPI(t, reply{status: 404, body: `{}`})
	for _, err := range api.client(t).Automations.ListAll(context.Background(), nil) {
		if !errors.Is(err, ErrNotFound) {
			t.Fatalf("got %v", err)
		}
	}
	api2 := newFakeAPI(t, page("automations", "["+automationJSON+","+automationJSON+"]", 1, 5))
	for range api2.client(t).Automations.ListAll(context.Background(), nil) {
		break
	}
	if len(api2.recordedCalls()) != 1 {
		t.Fatal("break must stop paging")
	}
}

func TestDeleteAndSingleGets(t *testing.T) {
	ctx := context.Background()
	api := newFakeAPI(t, reply{status: 200, body: `{"deleted":true}`})
	if ok, err := api.client(t).WhatsApp.Contacts.Delete(ctx, "c1"); err != nil || !ok {
		t.Fatalf("%v %v", ok, err)
	}
	api2 := newFakeAPI(t, reply{status: 204})
	if ok, err := api2.client(t).WhatsApp.Contacts.Delete(ctx, "c1"); err != nil || ok {
		t.Fatalf("%v %v", ok, err)
	}
}
