#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] })
    .toString()
    .trim();

const work = mkdtempSync(join(tmpdir(), 'autodm-sdk-smoke-'));
try {
  const tarball = run('pnpm', ['pack', '--pack-destination', work], root).split('\n').pop();
  const vectors = readFileSync(new URL('../../../fixtures/webhooks/signatures.json', import.meta.url), 'utf8');

  writeFileSync(join(work, 'package.json'), JSON.stringify({ name: 'smoke', private: true, type: 'module' }));
  writeFileSync(join(work, 'vectors.json'), vectors);
  run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', tarball], work);
  run(
    'npm',
    ['install', '--no-audit', '--no-fund', '--ignore-scripts', 'typescript@5.9.3', '@types/node@22.19.1'],
    work,
  );

  writeFileSync(
    join(work, 'esm.mjs'),
    `import { AutoDM, verifyWebhook, VERSION } from 'autodm-sdk';
import { readFileSync } from 'node:fs';
const v = JSON.parse(readFileSync('vectors.json', 'utf8'));
const c = v.cases[0];
const event = await verifyWebhook(c.payload, c.header, v.secret, { now: c.now });
if (event.type !== 'contact.created') throw new Error('esm: wrong event');
if (typeof new AutoDM({ apiKey: 'k' }).whatsapp.messages.send !== 'function') throw new Error('esm: no client');
console.log('esm ok', VERSION);
`,
  );
  writeFileSync(
    join(work, 'cjs.cjs'),
    `const { AutoDM, APIError, RateLimitError } = require('autodm-sdk');
if (!(new RateLimitError(429, {}, new Headers()) instanceof APIError)) throw new Error('cjs: error classes');
new AutoDM({ apiKey: 'k' });
console.log('cjs ok');
`,
  );
  writeFileSync(
    join(work, 'consumer.ts'),
    `import { AutoDM, type WebhookEvent, type WebhookEventOf } from 'autodm-sdk';
const client = new AutoDM({ apiKey: 'k' });
export async function f(e: WebhookEvent): Promise<string | null> {
  const page = await client.automations.list({ limit: 1 });
  const id: string | undefined = page.automations[0]?.id;
  if (e.type === 'shop.order.paid') { const paid: WebhookEventOf<'shop.order.paid'> = e; return paid.data.order.currency; }
  return id ?? null;
}
`,
  );
  for (const resolution of ['node16', 'bundler']) {
    const module = resolution === 'node16' ? 'node16' : 'esnext';
    run(
      'npx',
      [
        'tsc',
        '--noEmit',
        '--strict',
        '--skipLibCheck',
        'false',
        '--types',
        'node',
        '--module',
        module,
        '--moduleResolution',
        resolution,
        '--target',
        'es2022',
        '--lib',
        'es2022,dom',
        'consumer.ts',
      ],
      work,
    );
    console.log(`types ok (${resolution})`);
  }
  console.log(run('node', ['esm.mjs'], work));
  console.log(run('node', ['cjs.cjs'], work));
} finally {
  rmSync(work, { recursive: true, force: true });
}
