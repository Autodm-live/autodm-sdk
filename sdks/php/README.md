# AutoDM SDK for PHP

The official PHP SDK for the [AutoDM](https://autodm.live) public API and webhooks. It needs PHP 8.2+, uses Guzzle 7
(or any PSR-18 client), and retries safely.

Add the package repository from [docs/INSTALL.md](../../docs/INSTALL.md#php) to your `composer.json`, then:

```sh
composer require autodm/autodm-sdk:0.1.1
```

## Usage

Create an API key in AutoDM **Developer settings**. Read keys can call GET endpoints; write keys can also create,
update and send.

```php
$autodm = new AutoDM\AutoDM(); // reads AUTODM_API_KEY

foreach ($autodm->automations->listAll() as $automation) {
    echo $automation->getName(), ' ', $automation->getSentCount(), PHP_EOL;
}

$message = $autodm->whatsapp->messages->send([
    'accountId' => $accountId,
    'to' => '15551234567',
    'template' => ['name' => 'order_update', 'language' => 'en', 'values' => ['#1042']],
    'idempotencyKey' => 'order-1042-shipped',
]);
echo $message->getStatus();
```

Request bodies can be arrays or the generated models in `AutoDM\Generated\Model`. `whatsapp->messages->send` adds an
`idempotencyKey` when you leave it out, so a retried request never sends twice.

## Send a WhatsApp Flow

List published WhatsApp Flows with either key. To send, use a write key and a recipient who messaged you within the last 24 hours. Keep the Flow ID as a string and reuse the request ID on retries.

```php
$flows = $autodm->whatsapp->flows->list($accountId);
$matches = array_filter($flows, fn ($item) => $item->getId() === $selectedFlowId);
if (!$matches) {
    throw new InvalidArgumentException('Choose a published Flow for this number.');
}
$message = $autodm->whatsapp->messages->send([
    'accountId' => $accountId,
    'contactId' => $contactId,
    'flow' => ['flowId' => reset($matches)->getId(), 'body' => 'How was your visit?', 'cta' => 'Give feedback'],
    'idempotencyKey' => $requestId,
]);
```

## Webhooks

Pass the raw body, not decoded JSON.

```php
use AutoDM\Exception\WebhookVerificationException;
use AutoDM\Generated\Model\LeadCapturedEvent;
use AutoDM\Generated\Model\ShopOrderPaidEvent;

$autodm = new AutoDM\AutoDM(['webhookSecret' => getenv('AUTODM_WEBHOOK_SECRET')]);

try {
    $event = $autodm->webhooks->verify(file_get_contents('php://input'), getallheaders());
} catch (WebhookVerificationException $e) {
    http_response_code(400);
    exit($e->reason);
}

match (true) {
    $event instanceof LeadCapturedEvent => saveLead($event->getData()->getEmail()),
    $event instanceof ShopOrderPaidEvent => recordSale($event->getData()->getOrder()->getTotalMinor()),
    default => null,
};
http_response_code(204);
```

In Laravel use `$request->getContent()` and `$request->headers->all()`. For PSR-7 requests, call
`$autodm->webhooks->verifyRequest($request)`. An event type this SDK version doesn't know yet comes back as
`AutoDM\GenericWebhookEvent` instead of throwing. Retries send the same `getId()`, so you can skip repeats.

## Errors and retries

Connection errors, timeouts, 408, 429 and 5xx responses are retried twice with backoff, honouring `Retry-After`.
Requests that could run twice (creating an automation, template or contact) are retried only on 429.

```php
use AutoDM\Exception\NotFoundException;
use AutoDM\Exception\RateLimitException;

try {
    $autodm->automations->retrieve($id);
} catch (NotFoundException) {
    // ...
} catch (RateLimitException $e) {
    echo $e->retryAfterSeconds(), ' ', $e->rateLimit()['remaining'];
}
```

Every API exception extends `AutoDM\Exception\ApiException` (`$status`, `$body`, `$headers`). Other exceptions:
`ApiConnectionException`, `ApiTimeoutException`, and `ApiResponseValidationException` when a 2xx body doesn't match
the models.

## Options

| Option | Default |
| --- | --- |
| `apiKey` | `AUTODM_API_KEY` |
| `baseUrl` | `AUTODM_BASE_URL`, then `https://api.autodm.live/public/v1` |
| `timeout` | `60.0` seconds per attempt |
| `maxRetries` | `2` |
| `webhookSecret` | `AUTODM_WEBHOOK_SECRET` |
| `httpClient` | any `Psr\Http\Client\ClientInterface`; Guzzle by default |
| `defaultHeaders` | extra headers for every request |

Every method also takes an `$options` array: `['timeout' => 10.0, 'maxRetries' => 0, 'headers' => [...]]`.
