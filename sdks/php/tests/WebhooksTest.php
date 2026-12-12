<?php

declare(strict_types=1);

namespace AutoDM\Tests;

use AutoDM\AutoDM;
use AutoDM\Exception\WebhookVerificationException;
use AutoDM\GenericWebhookEvent;
use AutoDM\Generated\Model\ContactCreatedEvent;
use AutoDM\Generated\Model\ShopOrderRefundedEvent;
use AutoDM\Webhooks;
use GuzzleHttp\Psr7\Request;
use PHPUnit\Framework\Attributes\DataProvider;

final class WebhooksTest extends TestCase
{
    /** @return iterable<string, array{array<string, mixed>, array<string, mixed>}> */
    public static function vectors(): iterable
    {
        $file = self::readJson('fixtures', 'webhooks', 'signatures.json');
        foreach ($file['cases'] as $case) {
            yield $case['name'] => [$case, $file];
        }
    }

    /**
     * @param array<string, mixed> $case
     * @param array<string, mixed> $file
     */
    #[DataProvider('vectors')]
    public function testSharedSignatureVectors(array $case, array $file): void
    {
        $run = fn () => Webhooks::verifySignature($case['payload'], $case['header'], $file['secret'], $file['toleranceSeconds'], $case['now']);
        if ($case['expect'] === 'ok') {
            $event = $run();
            $expected = json_decode($case['payload'], true);
            self::assertSame($expected['id'], $event->getId());
            self::assertSame($expected['type'], $event->getType());
            return;
        }
        try {
            $run();
            self::fail('expected a verification error');
        } catch (WebhookVerificationException $e) {
            self::assertSame($case['expect']['error'], $e->reason);
        }
    }

    private static function sign(string $body, int $t, string $secret): string
    {
        return "t={$t},v1=" . hash_hmac('sha256', "{$t}.{$body}", $secret);
    }

    /** @return iterable<string, array{string}> */
    public static function eventTypes(): iterable
    {
        foreach (self::readJson('fixtures', 'webhooks', 'events', 'index.json') as $type) {
            yield $type => [$type];
        }
    }

    #[DataProvider('eventTypes')]
    public function testEveryEventFixtureBecomesItsModel(string $type): void
    {
        $body = json_encode(self::readJson('fixtures', 'webhooks', 'events', "{$type}.json"), JSON_THROW_ON_ERROR);
        $event = Webhooks::verifySignature($body, self::sign($body, time(), 'whsec_fixture'), 'whsec_fixture');
        self::assertNotInstanceOf(GenericWebhookEvent::class, $event, "no model for {$type}");
        self::assertSame($type, $event->getType());
        self::assertStringStartsWith('evt_', $event->getId());
    }

    public function testTypedDataIsReadable(): void
    {
        $body = json_encode(self::readJson('fixtures', 'webhooks', 'events', 'shop.order.refunded.json'), JSON_THROW_ON_ERROR);
        $event = Webhooks::verifySignature($body, self::sign($body, time(), 's'), 's');
        self::assertInstanceOf(ShopOrderRefundedEvent::class, $event);
        self::assertGreaterThan(0, $event->getData()->getAmountMinor());
        self::assertSame('INR', $event->getData()->getOrder()->getCurrency());
    }

    public function testUnknownTypeIsGeneric(): void
    {
        $body = '{"id":"evt_1","type":"brand.new","createdAt":"2026-12-12T00:00:00Z","data":{"x":1},"test":true}';
        $event = Webhooks::verifySignature($body, self::sign($body, time(), 's'), 's');
        self::assertInstanceOf(GenericWebhookEvent::class, $event);
        self::assertSame(['x' => 1], $event->data);
        self::assertTrue($event->test);
    }

    public function testInvalidPayloads(): void
    {
        foreach (['[1]', '', '"x"'] as $body) {
            try {
                Webhooks::verifySignature($body, self::sign($body, time(), 's'), 's');
                self::fail("{$body} should fail");
            } catch (WebhookVerificationException $e) {
                self::assertSame(WebhookVerificationException::INVALID_PAYLOAD, $e->reason);
            }
        }
    }

    public function testHeaderSourcesAndClient(): void
    {
        $file = self::readJson('fixtures', 'webhooks', 'signatures.json');
        $case = $file['cases'][0];
        $client = new AutoDM(['apiKey' => 'k', 'webhookSecret' => $file['secret']]);
        foreach ([
            ['AutoDM-Signature' => $case['header']],
            ['autodm-signature' => [$case['header']]],
            ['HTTP_AUTODM_SIGNATURE' => $case['header']],
        ] as $headers) {
            self::assertInstanceOf(ContactCreatedEvent::class, $client->webhooks->verify($case['payload'], $headers, null, 300, $case['now']));
        }
        $request = new Request('POST', '/hook', ['AutoDM-Signature' => self::sign($case['payload'], time(), $file['secret'])], $case['payload']);
        self::assertInstanceOf(ContactCreatedEvent::class, $client->webhooks->verifyRequest($request));
    }

    public function testSecretRequired(): void
    {
        putenv('AUTODM_WEBHOOK_SECRET');
        $client = new AutoDM(['apiKey' => 'k']);
        $this->expectException(\InvalidArgumentException::class);
        $client->webhooks->verify('{}', 't=1,v1=' . str_repeat('0', 64));
    }

    public function testEmptySecretRejected(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        Webhooks::verifySignature('{}', 't=1,v1=' . str_repeat('0', 64), '');
    }
}
