<?php

declare(strict_types=1);

namespace AutoDM\Tests\Live;

use AutoDM\AutoDM;
use AutoDM\Exception\AuthenticationException;
use AutoDM\Exception\NotFoundException;
use AutoDM\Exception\PermissionDeniedException;
use PHPUnit\Framework\TestCase;

/** Calls the real API with a read-only key: AUTODM_LIVE_API_KEY=... vendor/bin/phpunit --testsuite live */
final class ContractTest extends TestCase
{
    private function sdk(?string $key = null): AutoDM
    {
        $apiKey = getenv('AUTODM_LIVE_API_KEY');
        if (!is_string($apiKey) || $apiKey === '') {
            self::markTestSkipped('AUTODM_LIVE_API_KEY is not set');
        }
        $base = getenv('AUTODM_LIVE_BASE_URL');
        return new AutoDM(['apiKey' => $key ?? $apiKey, 'maxRetries' => 3] + (is_string($base) && $base !== '' ? ['baseUrl' => $base] : []));
    }

    public function testReadEndpointsDecode(): void
    {
        $sdk = $this->sdk();
        $page = $sdk->automations->list(null, 5);
        if ($page->items !== []) {
            $id = (string) $page->items[0]->getId();
            self::assertSame($id, (string) $sdk->automations->retrieve($id)->getId());
            $sdk->automations->stats($id);
        }
        $sdk->templates->list(null, 5);
        try {
            $accounts = $sdk->whatsapp->accounts->list();
        } catch (PermissionDeniedException) {
            return;
        }
        if ($accounts !== []) {
            $accountId = (string) $accounts[0]->getId();
            $sdk->whatsapp->templates->list($accountId);
            $sdk->whatsapp->contacts->list($accountId, ['limit' => 5]);
            $sdk->whatsapp->messages->list(['accountId' => $accountId, 'limit' => 5]);
        }
        self::assertTrue(true);
    }

    public function testErrors(): void
    {
        $sdk = $this->sdk();
        try {
            $sdk->automations->retrieve('00000000-0000-4000-8000-000000000000');
            self::fail('expected 404');
        } catch (NotFoundException $e) {
            self::assertSame(404, $e->status);
        }
        $this->expectException(AuthenticationException::class);
        $this->sdk('adpk_invalid')->automations->list(null, null, ['maxRetries' => 0]);
    }
}
