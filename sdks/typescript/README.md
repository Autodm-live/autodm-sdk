# autodm-sdk

The official TypeScript SDK for the [AutoDM](https://autodm.live) public API and webhooks. It works in Node.js 22+,
Bun, Deno and Cloudflare Workers, has no runtime dependencies, and ships both ESM and CommonJS.

```sh
npm install https://github.com/Autodm-live/autodm-sdk/releases/download/typescript-v0.1.1/autodm-sdk-0.1.1.tgz
```

The SDK is distributed through GitHub; see [docs/INSTALL.md](../../docs/INSTALL.md) for every option.

## Usage

Create an API key in AutoDM **Developer settings**. Read keys can call GET endpoints; write keys can also create,
update and send.

```ts
import { AutoDM } from 'autodm-sdk';

const autodm = new AutoDM(); // reads AUTODM_API_KEY

const { automations } = await autodm.automations.list({ limit: 50 });

for await (const contact of autodm.whatsapp.contacts.listAll({ accountId, tag: 'lead' })) {
  console.log(contact.name, contact.phone);
}

const message = await autodm.whatsapp.messages.send({
  accountId,
  to: '919876543210',
  template: { name: 'order_update', language: 'en', values: ['#1042'] },
});
```

`whatsapp.messages.send` adds an `idempotencyKey` when you leave it out, so a retried request never sends twice.
Pass your own key (an order id, for example) to make your own retries safe too.

## Send a WhatsApp Flow

List published Flows using either key scope. Sending requires a write key and a message from the contact
within the last 24 hours. Use the same `requestId` for retries.

```ts
const flows = await autodm.whatsapp.flows.list({ accountId });
const flow = flows.find((item) => item.id === selectedFlowId);
if (!flow) throw new Error('Choose a published WhatsApp Flow.');

const sent = await autodm.whatsapp.messages.send({
  accountId,
  contactId,
  flow: { flowId: flow.id, body: 'How was your visit?', cta: 'Give feedback' },
  idempotencyKey: requestId,
});
```

The body allows up to 1,024 characters. The button label allows up to 20 characters without emoji or line breaks.
Use `sent.id` to retrieve the delivery status and `sent.flowId` to identify the Flow.

## Webhooks

Pass the raw body, not parsed JSON: re-serialising changes the bytes and the signature no longer matches.

```ts
import { AutoDM, WebhookVerificationError } from 'autodm-sdk';

const autodm = new AutoDM({ webhookSecret: process.env.AUTODM_WEBHOOK_SECRET });

export async function POST(request: Request) {
  const body = await request.text();
  try {
    const event = await autodm.webhooks.verify(body, request.headers);
    switch (event.type) {
      case 'lead.captured':
        console.log(event.data.email);
        break;
      case 'shop.order.paid':
        console.log(event.data.order.totalMinor, event.data.order.currency);
        break;
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof WebhookVerificationError) return new Response(error.code, { status: 400 });
    throw error;
  }
}
```

With Express, use `express.raw({ type: 'application/json' })` on the webhook route and pass `req.body` and
`req.headers`. Use `event.id` to skip repeats: retries send the same id.

## Errors and retries

Connection errors, timeouts, 408, 429 and 5xx responses are retried twice with backoff, honouring `Retry-After`.
Requests that could run twice (creating an automation or template) are retried only on 429.

```ts
import { RateLimitError, NotFoundError } from 'autodm-sdk';

try {
  await autodm.automations.retrieve(id);
} catch (error) {
  if (error instanceof NotFoundError) {
    /* ... */
  }
  if (error instanceof RateLimitError) console.log(error.retryAfterSeconds, error.rateLimit.remaining);
}
```

## Options

| Option          | Default                                                     |
| --------------- | ----------------------------------------------------------- |
| `apiKey`        | `AUTODM_API_KEY`                                            |
| `baseURL`       | `AUTODM_BASE_URL`, then `https://api.autodm.live/public/v1` |
| `timeout`       | `60000` ms per attempt                                      |
| `maxRetries`    | `2`                                                         |
| `webhookSecret` | `AUTODM_WEBHOOK_SECRET`                                     |
| `fetch`         | `globalThis.fetch`                                          |

Every method also takes `{ timeout, maxRetries, signal, headers }` as its last argument.

## Types

All request and response types are exported (`Automation`, `WhatsAppContact`, `WebhookEvent`,
`WebhookEventOf<'shop.order.paid'>` ...), along with the raw generated `paths`, `components` and `webhooks` types.
