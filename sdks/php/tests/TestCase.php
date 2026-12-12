<?php

declare(strict_types=1);

namespace AutoDM\Tests;

use AutoDM\AutoDM;
use GuzzleHttp\Client;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Middleware;
use GuzzleHttp\Psr7\Response;
use Psr\Http\Message\RequestInterface;

abstract class TestCase extends \PHPUnit\Framework\TestCase
{
    public const AUTOMATION = [
        'id' => '5b1d2c3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
        'name' => 'Free guide',
        'platform' => 'INSTAGRAM',
        'status' => 'ACTIVE',
        'triggerCount' => 3,
        'sentCount' => 3,
        'failCount' => 0,
        'trigger' => ['type' => 'COMMENT'],
        'action' => ['message' => 'Hi'],
    ];

    /** @var list<array{request: RequestInterface}> */
    protected array $history = [];

    public static function root(string ...$parts): string
    {
        return dirname(__DIR__, 3) . '/' . implode('/', $parts);
    }

    public static function readJson(string ...$parts): mixed
    {
        return json_decode((string) file_get_contents(self::root(...$parts)), true, 512, JSON_THROW_ON_ERROR);
    }

    /** @param array<string, string> $headers */
    public static function json(int $status, mixed $body, array $headers = []): Response
    {
        return new Response($status, ['Content-Type' => 'application/json'] + $headers, json_encode($body, JSON_THROW_ON_ERROR));
    }

    /**
     * @param list<Response|\Throwable> $replies
     * @param array<string, mixed> $options
     */
    protected function client(array $replies, array $options = []): AutoDM
    {
        $this->history = [];
        $stack = HandlerStack::create(new MockHandler($replies));
        $stack->push(Middleware::history($this->history));
        return new AutoDM($options + [
            'apiKey' => 'adpk_test',
            'baseUrl' => 'https://api.test/public/v1',
            'httpClient' => new Client(['handler' => $stack]),
            'sleep' => static function (float $s): void {
            },
        ]);
    }

    protected function request(int $i): RequestInterface
    {
        return $this->history[$i]['request'];
    }

    /** @return array<string, mixed> */
    protected function body(int $i): array
    {
        return json_decode((string) $this->request($i)->getBody(), true) ?? [];
    }
}
