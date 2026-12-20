# AutoDM SDK for Go

The official Go SDK for the [AutoDM](https://autodm.live) public API and webhooks. It needs Go 1.24+, takes a
`context.Context` everywhere, and retries safely.

```sh
go get github.com/Autodm-live/autodm-sdk/sdks/go@v0.1.1
```

## Usage

Create an API key in AutoDM **Developer settings**. Read keys can call GET endpoints; write keys can also create,
update and send.

List published WhatsApp Flows with either key. To send, use a write key and a recipient who messaged you within the last 24 hours. Keep the Flow ID as a string and reuse the request ID on retries.

```go
import autodm "github.com/Autodm-live/autodm-sdk/sdks/go"

client, err := autodm.NewClient() // reads AUTODM_API_KEY
if err != nil {
	log.Fatal(err)
}

for automation, err := range client.Automations.ListAll(ctx, nil) {
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println(automation.Name, automation.SentCount)
}

flows, err := client.WhatsApp.Flows.List(ctx, accountID.String())
if err != nil {
	log.Fatal(err)
}
var selected *autodm.WhatsAppFlow
for i := range flows {
	if flows[i].ID == selectedFlowID {
		selected = &flows[i]
		break
	}
}
if selected == nil {
	log.Fatal("Choose a published Flow for this number")
}
message, err := client.WhatsApp.Messages.Send(ctx, autodm.WhatsAppMessageSend{
	AccountID:      accountID,
	ContactID:      &contactID,
	Flow:           &autodm.WhatsAppFlowMessage{FlowID: selected.ID, Body: "How was your visit?", Cta: "Give feedback"},
	IdempotencyKey: &requestID,
})
if err != nil {
	log.Fatal(err)
}
fmt.Println(message.Status)
```

`WhatsApp.Messages.Send` sets a random `IdempotencyKey` when you leave it empty, and every retry reuses it, so a
message is never sent twice.

## Webhooks

```go
http.HandleFunc("/autodm", func(w http.ResponseWriter, r *http.Request) {
	body, _ := io.ReadAll(r.Body)
	event, err := client.Webhooks.Verify(body, r.Header, nil) // AUTODM_WEBHOOK_SECRET
	if err != nil {
		http.Error(w, "bad signature", http.StatusBadRequest)
		return
	}
	typed, err := event.Decode()
	switch e := typed.(type) {
	case autodm.LeadCapturedEvent:
		saveLead(e.Data.Email)
	case autodm.ShopOrderPaidEvent:
		recordSale(e.Data.Order.TotalMinor, e.Data.Order.Currency)
	}
	w.WriteHeader(http.StatusNoContent)
})
```

Verify the raw body before decoding it. `event.ID` is the same on every retry, so you can skip repeats. For an event
type this SDK version doesn't know yet, `Decode` returns `autodm.ErrUnknownEventType`, and `event.Data` still holds
the payload.

## Errors and retries

Connection errors, timeouts, 408, 429 and 5xx responses are retried twice with backoff, honouring `Retry-After`.
Requests that could run twice (creating an automation, template or contact) are retried only on 429.

```go
_, err := client.Automations.Get(ctx, id)
switch {
case errors.Is(err, autodm.ErrNotFound):
	// ...
case errors.Is(err, autodm.ErrRateLimited):
	var apiErr *autodm.APIError
	errors.As(err, &apiErr)
	wait, _ := apiErr.RetryAfter()
	fmt.Println(wait, *apiErr.RateLimit.Remaining)
}
```

`*autodm.APIError` carries `StatusCode`, the raw `Body` and the headers. Other errors: `*ConnectionError`,
`*TimeoutError`, `*DecodeError`, and the context's own error when you cancel.

## Options

| Option | Default |
| --- | --- |
| `WithAPIKey` | `AUTODM_API_KEY` |
| `WithBaseURL` | `AUTODM_BASE_URL`, then `https://api.autodm.live/public/v1` |
| `WithTimeout` | 60 seconds per attempt |
| `WithMaxRetries` | 2 |
| `WithWebhookSecret` | `AUTODM_WEBHOOK_SECRET` |
| `WithHTTPClient`, `WithHeader` | your own `*http.Client`, extra headers |

Every method also takes `autodm.WithRequestTimeout`, `WithRequestMaxRetries` and `WithRequestHeader` options.

Types such as `Automation` and the 16 `*Event` structs are generated from the OpenAPI spec into `types.gen.go`.
