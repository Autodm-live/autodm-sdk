<?php

declare(strict_types=1);

namespace AutoDM\Tests;

final class CoverageTest extends TestCase
{
    public function testEveryOperationInTheSpecHasAMethod(): void
    {
        $spec = self::readJson('spec', 'openapi.json');
        $expected = [];
        foreach ($spec['paths'] as $path => $ops) {
            foreach ($ops as $method => $op) {
                if ($op['operationId'] !== 'getOpenApi') {
                    $expected[] = strtoupper($method) . ' ' . $path;
                }
            }
        }
        $generic = self::AUTOMATION + ['format' => 'TEXT', 'messages' => [], 'accounts' => [], 'templates' => [], 'flows' => [], 'contacts' => [], 'automations' => [], 'page' => 1, 'totalPages' => 1];
        $replies = array_fill(0, count($expected), self::json(200, $generic));
        // The three message calls come last and return a delivery status.
        foreach (array_keys(array_slice($replies, -3, null, true)) as $i) {
            $replies[$i] = self::json(200, ['status' => 'ACCEPTED'] + $generic);
        }
        $c = $this->client($replies);
        $id = '{id}';
        $c->automations->list();
        $c->automations->create([]);
        $c->automations->retrieve($id);
        $c->automations->pause($id);
        $c->automations->resume($id);
        $c->automations->stats($id);
        $c->templates->list();
        $c->templates->create([]);
        $c->templates->retrieve($id);
        $c->whatsapp->accounts->list();
        $c->whatsapp->templates->list('a');
        $c->whatsapp->flows->list('a');
        $c->whatsapp->contacts->list('a');
        $c->whatsapp->contacts->create([]);
        $c->whatsapp->contacts->retrieve($id);
        $c->whatsapp->contacts->update($id, []);
        $c->whatsapp->contacts->delete($id);
        $c->whatsapp->messages->send([]);
        $c->whatsapp->messages->list();
        $c->whatsapp->messages->retrieve($id);

        $called = array_map(
            fn ($h) => $h['request']->getMethod() . ' ' . substr(rawurldecode($h['request']->getUri()->getPath()), strlen('/public/v1')),
            $this->history,
        );
        sort($called);
        sort($expected);
        self::assertSame($expected, $called);
    }
}
