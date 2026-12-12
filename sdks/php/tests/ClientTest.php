<?php

declare(strict_types=1);

namespace AutoDM\Tests;

use AutoDM\AutoDM;
use AutoDM\Exception\ApiConnectionException;
use AutoDM\Exception\ApiException;
use AutoDM\Exception\ApiTimeoutException;
use AutoDM\Exception\AuthenticationException;
use AutoDM\Exception\AutoDMException;
use AutoDM\Exception\BadRequestException;
use AutoDM\Exception\ConflictException;
use AutoDM\Exception\InternalServerException;
use AutoDM\Exception\NotFoundException;
use AutoDM\Exception\PermissionDeniedException;
use AutoDM\Exception\RateLimitException;
use AutoDM\Exception\UnprocessableEntityException;
use AutoDM\Generated\Model\WhatsAppContactUpdate;
use AutoDM\Generated\Model\WhatsAppTemplate;
use AutoDM\Version;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Psr7\Request;
use GuzzleHttp\Psr7\Response;
use PHPUnit\Framework\Attributes\DataProvider;

final class ClientTest extends TestCase
{
    private static function page(string $key, array $items, int $page, int $totalPages): Response
    {
        return self::json(200, [$key => $items, 'total' => 3, 'page' => $page, 'limit' => 2, 'totalPages' => $totalPages]);
    }

    public function testRequestShape(): void
    {
        $c = $this->client([self::page('automations', [], 1, 1)], ['defaultHeaders' => ['X-Team' => 'growth']]);
        $c->automations->list(2, 50, ['headers' => ['X-Trace' => '1']]);
        $r = $this->request(0);
        self::assertSame('https://api.test/public/v1/automations?page=2&limit=50', (string) $r->getUri());
        self::assertSame('Bearer adpk_test', $r->getHeaderLine('Authorization'));
        self::assertSame('php/' . Version::VERSION, $r->getHeaderLine('X-AutoDM-SDK'));
        self::assertSame('autodm-sdk-php/' . Version::VERSION, $r->getHeaderLine('User-Agent'));
        self::assertSame('growth', $r->getHeaderLine('X-Team'));
        self::assertSame('1', $r->getHeaderLine('X-Trace'));
        self::assertFalse($r->hasHeader('Content-Type'));
    }

    public function testPathAndBody(): void
    {
        $c = $this->client([self::json(200, ['name' => 'Jane'])]);
        $contact = $c->whatsapp->contacts->update('a/b', ['name' => 'Jane']);
        self::assertSame('Jane', $contact->getName());
        self::assertSame('/public/v1/whatsapp/contacts/a%2Fb', $this->request(0)->getUri()->getPath());
        self::assertSame('PATCH', $this->request(0)->getMethod());
        self::assertSame(['name' => 'Jane'], $this->body(0));
        self::assertSame('application/json', $this->request(0)->getHeaderLine('Content-Type'));
    }

    public function testModelBodies(): void
    {
        $c = $this->client([self::json(200, [])]);
        $c->whatsapp->contacts->update('c1', new WhatsAppContactUpdate(['name' => 'Ravi', 'tags' => ['vip']]));
        self::assertSame(['name' => 'Ravi', 'tags' => ['vip']], $this->body(0));
    }

    public function testEnvironmentAndMissingKey(): void
    {
        putenv('AUTODM_API_KEY=adpk_env');
        putenv('AUTODM_BASE_URL=https://env.test/v1');
        try {
            $c = $this->client([self::json(200, ['accounts' => []])], ['apiKey' => null, 'baseUrl' => null]);
        } finally {
            putenv('AUTODM_API_KEY');
            putenv('AUTODM_BASE_URL');
        }
        self::assertSame([], $c->whatsapp->accounts->list());
        self::assertSame('https://env.test/v1/whatsapp/accounts', (string) $this->request(0)->getUri());
        self::assertSame('Bearer adpk_env', $this->request(0)->getHeaderLine('Authorization'));
        $this->expectException(AutoDMException::class);
        new AutoDM();
    }

    /** @return iterable<array{int, class-string<ApiException>}> */
    public static function statuses(): iterable
    {
        yield [400, BadRequestException::class];
        yield [401, AuthenticationException::class];
        yield [403, PermissionDeniedException::class];
        yield [404, NotFoundException::class];
        yield [409, ConflictException::class];
        yield [422, UnprocessableEntityException::class];
        yield [500, InternalServerException::class];
        yield [418, ApiException::class];
    }

    /** @param class-string<ApiException> $class */
    #[DataProvider('statuses')]
    public function testErrorMapping(int $status, string $class): void
    {
        $c = $this->client([self::json($status, ['message' => ['name is required', 'bad id']])], ['maxRetries' => 0]);
        try {
            $c->automations->retrieve('x');
            self::fail('expected an exception');
        } catch (ApiException $e) {
            self::assertSame($class, $e::class);
            self::assertSame($status, $e->status);
            self::assertSame("{$status}: name is required; bad id", $e->getMessage());
        }
    }

    public function testErrorBodies(): void
    {
        $cases = [
            '418: teapot' => new Response(418, ['Content-Type' => 'text/plain'], 'teapot'),
            '418: request failed' => new Response(418),
            '418: plain' => self::json(418, ['message' => 'plain']),
        ];
        foreach ($cases as $want => $response) {
            try {
                $this->client([$response])->templates->list();
                self::fail('expected an exception');
            } catch (ApiException $e) {
                self::assertSame($want, $e->getMessage());
            }
        }
        try {
            $this->client([new Response(418, ['Content-Type' => 'application/json'], '{oops')])->templates->list();
        } catch (ApiException $e) {
            self::assertSame('{oops', $e->body);
        }
    }

    public function testRateLimitDetails(): void
    {
        $c = $this->client([self::json(429, ['message' => 'Too many'], ['Retry-After' => '42', 'RateLimit-Remaining' => '0', 'RateLimit-Limit' => '60', 'RateLimit-Reset' => 'x'])], ['maxRetries' => 0]);
        try {
            $c->automations->list();
            self::fail('expected an exception');
        } catch (RateLimitException $e) {
            self::assertSame(42.0, $e->retryAfterSeconds());
            self::assertSame(['limit' => 60, 'remaining' => 0, 'resetSeconds' => null], $e->rateLimit());
        }
        $later = gmdate('D, d M Y H:i:s \G\M\T', time() + 30);
        self::assertGreaterThan(25, (new RateLimitException(429, null, ['Retry-After' => [$later]]))->retryAfterSeconds());
        self::assertNull((new RateLimitException(429, null, ['Retry-After' => ['soon']]))->retryAfterSeconds());
        self::assertNull((new RateLimitException(429, null, []))->retryAfterSeconds());
    }

    public function testRetriesGetOn503And429(): void
    {
        $c = $this->client([
            self::json(503, [], ['Retry-After' => '0']),
            self::json(429, [], ['Retry-After' => '0']),
            self::json(200, ['accounts' => []]),
        ]);
        self::assertSame([], $c->whatsapp->accounts->list());
        self::assertSame(['0', '1', '2'], array_map(fn ($h) => $h['request']->getHeaderLine('X-AutoDM-Retry-Count'), $this->history));
    }

    public function testLongRetryAfterFallsBackToBackoff(): void
    {
        $waits = [];
        $c = $this->client([self::json(503, [], ['Retry-After' => '3600']), self::json(200, ['accounts' => []])], [
            'sleep' => function (float $s) use (&$waits): void {
                $waits[] = $s;
            },
        ]);
        $c->whatsapp->accounts->list();
        self::assertGreaterThan(0, $waits[0]);
        self::assertLessThanOrEqual(0.5, $waits[0]);
    }

    public function testGivesUpAfterMaxRetries(): void
    {
        $c = $this->client([self::json(503, [], ['Retry-After' => '0']), self::json(503, [], ['Retry-After' => '0'])], ['maxRetries' => 1]);
        $this->expectException(InternalServerException::class);
        try {
            $c->automations->list();
        } finally {
            self::assertCount(2, $this->history);
        }
    }

    public function testNoRetryForNonIdempotentPost(): void
    {
        $c = $this->client([self::json(500, [], ['Retry-After' => '0']), self::json(201, self::AUTOMATION)]);
        try {
            $c->automations->create(['name' => 'x']);
            self::fail('expected an exception');
        } catch (InternalServerException) {
            self::assertCount(1, $this->history);
        }
        $down = $this->client([new ConnectException('down', new Request('POST', '/')), self::json(201, [])]);
        try {
            $down->templates->create(['name' => 'x']);
            self::fail('expected an exception');
        } catch (ApiConnectionException $e) {
            self::assertNotInstanceOf(ApiTimeoutException::class, $e);
            self::assertCount(1, $this->history);
        }
    }

    public function testTimeoutIsItsOwnException(): void
    {
        $c = $this->client([new ConnectException('Operation timed out after 60000 ms', new Request('GET', '/'), null, ['errno' => 28])], ['maxRetries' => 0]);
        $this->expectException(ApiTimeoutException::class);
        $c->automations->list(null, null, ['timeout' => 1.0]);
    }

    public function testPostRetriedOn429AndGetOnConnectionErrors(): void
    {
        $c = $this->client([self::json(429, [], ['Retry-After' => '0']), self::json(201, self::AUTOMATION)]);
        self::assertSame('Free guide', $c->automations->create(['name' => 'x'])->getName());
        self::assertCount(2, $this->history);

        $c2 = $this->client([new ConnectException('down', new Request('GET', '/')), self::json(200, ['accounts' => []])]);
        self::assertSame([], $c2->whatsapp->accounts->list());
        self::assertCount(2, $this->history);
    }

    public function testIdempotencyKeyAddedOnceAndKept(): void
    {
        $c = $this->client([self::json(503, [], ['Retry-After' => '0']), self::json(201, [])]);
        $c->whatsapp->messages->send(['accountId' => 'acc', 'to' => '15551234567']);
        self::assertMatchesRegularExpression('/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/', $this->body(0)['idempotencyKey']);
        self::assertSame($this->body(0)['idempotencyKey'], $this->body(1)['idempotencyKey']);

        $c2 = $this->client([self::json(201, [])]);
        $c2->whatsapp->messages->send(['accountId' => 'acc', 'idempotencyKey' => 'order-42']);
        self::assertSame('order-42', $this->body(0)['idempotencyKey']);
    }

    public function testListAllWalksPages(): void
    {
        $c = $this->client([self::page('automations', [self::AUTOMATION, self::AUTOMATION], 1, 2), self::page('automations', [self::AUTOMATION], 2, 2)]);
        self::assertCount(3, iterator_to_array($c->automations->listAll(null, 2), false));
        self::assertSame(['page=1&limit=2', 'page=2&limit=2'], array_map(fn ($h) => $h['request']->getUri()->getQuery(), $this->history));

        $tpl = ['id' => '5b1d2c3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e', 'name' => 'T', 'format' => 'TEXT', 'messages' => []];
        self::assertCount(1, iterator_to_array($this->client([self::page('templates', [$tpl], 1, 1)])->templates->listAll(), false));

        $c3 = $this->client([self::page('contacts', [[], []], 1, 2), self::page('contacts', [[]], 2, 2)]);
        self::assertCount(3, iterator_to_array($c3->whatsapp->contacts->listAll('a', ['tag' => 'lead']), false));
        self::assertSame('accountId=a&page=1&tag=lead', $this->request(0)->getUri()->getQuery());

        $c4 = $this->client([self::page('messages', [[]], 3, 9), self::page('messages', [], 4, 9)]);
        self::assertCount(1, iterator_to_array($c4->whatsapp->messages->listAll(['page' => 3, 'status' => 'READ']), false));
    }

    public function testSingleResourcesAndDelete(): void
    {
        $c = $this->client([self::json(200, ['templates' => [['name' => 'order_update', 'variables' => []]]])]);
        self::assertInstanceOf(WhatsAppTemplate::class, $c->whatsapp->templates->list('a')[0]);
        self::assertTrue($this->client([self::json(200, ['deleted' => true])])->whatsapp->contacts->delete('c1'));
        self::assertFalse($this->client([new Response(204)])->whatsapp->contacts->delete('c1'));
    }

    public function testResponseThatBreaksTheModel(): void
    {
        $c = $this->client([self::json(200, ['status' => 'NOPE'])]);
        try {
            $c->whatsapp->messages->retrieve('m1');
            self::fail('expected an exception');
        } catch (\AutoDM\Exception\ApiResponseValidationException $e) {
            self::assertSame('WhatsAppMessage', $e->model);
            self::assertSame(['status' => 'NOPE'], $e->body);
        }
    }

    public function testBooleanQueryValues(): void
    {
        $c = $this->client([self::page('messages', [], 1, 1)]);
        $c->whatsapp->messages->list(['accountId' => 'a', 'status' => null]);
        self::assertSame('accountId=a', $this->request(0)->getUri()->getQuery());
    }
}
