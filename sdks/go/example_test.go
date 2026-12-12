package autodm_test

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"

	autodm "github.com/Autodm-live/autodm-sdk/sdks/go"
)

func Example() {
	client, err := autodm.NewClient() // reads AUTODM_API_KEY
	if err != nil {
		log.Fatal(err)
	}
	ctx := context.Background()
	for automation, err := range client.Automations.ListAll(ctx, nil) {
		if err != nil {
			log.Fatal(err)
		}
		fmt.Println(automation.Name, automation.SentCount)
	}
}

func ExampleWhatsAppMessagesService_Send() {
	client, _ := autodm.NewClient()
	to, key := "15551234567", "order-1042-shipped"
	message, err := client.WhatsApp.Messages.Send(context.Background(), autodm.WhatsAppMessageSend{
		To:             &to,
		IdempotencyKey: &key, // reusing it on a retry never sends twice
	})
	if errors.Is(err, autodm.ErrUnprocessableEntity) {
		log.Println("WhatsApp refused it:", err)
		return
	}
	fmt.Println(message.Status)
}

func ExampleWebhooks_Verify() {
	client, _ := autodm.NewClient(autodm.WithWebhookSecret("whsec_..."))
	http.HandleFunc("/autodm", func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		event, err := client.Webhooks.Verify(body, r.Header, nil)
		if err != nil {
			http.Error(w, "bad signature", http.StatusBadRequest)
			return
		}
		typed, err := event.Decode()
		if errors.Is(err, autodm.ErrUnknownEventType) {
			w.WriteHeader(http.StatusNoContent) // a newer event: upgrade the SDK to get its struct
			return
		}
		switch e := typed.(type) {
		case autodm.LeadCapturedEvent:
			fmt.Println("lead", e.Data.Email)
		case autodm.ShopOrderPaidEvent:
			fmt.Println("paid", e.Data.Order.TotalMinor, e.Data.Order.Currency)
		}
		w.WriteHeader(http.StatusNoContent)
	})
}
