import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { beforeAll, describe, expect, it } from 'vitest';
import { AuthenticationError, AutoDM, NotFoundError, PermissionDeniedError } from '../../src';
import { readJson } from '../helpers';

interface Spec {
  components: Record<string, unknown>;
  paths: Record<
    string,
    Record<
      string,
      { operationId: string; responses: Record<string, { content?: Record<string, { schema: unknown }> }> }
    >
  >;
}

const apiKey = process.env.AUTODM_LIVE_API_KEY;
const baseURL = process.env.AUTODM_LIVE_BASE_URL;
const spec = readJson<Spec>('../spec/openapi.json');

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema({ $id: 'spec', components: spec.components, paths: spec.paths });

const pointer = (part: string) => part.replace(/~/g, '~0').replace(/\//g, '~1');

function responseValidator(operationId: string, status = '200'): ValidateFunction {
  for (const [path, ops] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(ops)) {
      if (op.operationId !== operationId) continue;
      if (!op.responses[status]?.content?.['application/json']?.schema) {
        throw new Error(`${method} ${path} has no ${status} JSON schema`);
      }
      return ajv.compile({
        $ref: `spec#/paths/${pointer(path)}/${method}/responses/${status}/content/application~1json/schema`,
      });
    }
  }
  throw new Error(`operation ${operationId} not in spec`);
}

function expectMatches(operationId: string, body: unknown, status = '200') {
  const validate = responseValidator(operationId, status);
  expect(validate(body) ? null : { operationId, errors: validate.errors }).toBeNull();
}

describe.skipIf(!apiKey)('live API contract (read-only key)', () => {
  let client: AutoDM;
  beforeAll(() => {
    client = new AutoDM({ apiKey, ...(baseURL ? { baseURL } : {}), maxRetries: 3 });
  });

  it('automations: list, retrieve, stats match the spec', async () => {
    const page = await client.automations.list({ limit: 5 });
    expectMatches('listAutomations', page);
    const first = page.automations[0];
    if (!first) return;
    expectMatches('getAutomation', await client.automations.retrieve(first.id));
    expectMatches('getAutomationStats', await client.automations.stats(first.id));
  });

  it('templates: list and retrieve match the spec', async () => {
    const page = await client.templates.list({ limit: 5 });
    expectMatches('listTemplates', page);
    const first = page.templates[0];
    if (first) expectMatches('getTemplate', await client.templates.retrieve(first.id));
  });

  it('whatsapp: accounts, templates, contacts, messages match the spec', async () => {
    let accounts: Awaited<ReturnType<typeof client.whatsapp.accounts.list>>;
    try {
      accounts = await client.whatsapp.accounts.list();
    } catch (error) {
      if (error instanceof PermissionDeniedError) return;
      throw error;
    }
    expectMatches('listWhatsAppAccounts', { accounts });
    const accountId = accounts[0]?.id;
    if (!accountId) return;
    expectMatches('listWhatsAppTemplates', { templates: await client.whatsapp.templates.list({ accountId }) });
    const contacts = await client.whatsapp.contacts.list({ accountId, limit: 5 });
    expectMatches('listWhatsAppContacts', contacts);
    const contactId = contacts.contacts[0]?.id;
    if (contactId) expectMatches('getWhatsAppContact', await client.whatsapp.contacts.retrieve(contactId));
    const messages = await client.whatsapp.messages.list({ accountId, limit: 5 });
    expectMatches('listWhatsAppMessages', messages);
    const messageId = messages.messages[0]?.id;
    if (messageId) expectMatches('getWhatsAppMessage', await client.whatsapp.messages.retrieve(messageId));
  });

  it('a missing automation is a NotFoundError with the spec error body', async () => {
    const error = await client.automations.retrieve('00000000-0000-4000-8000-000000000000').catch((e) => e);
    expect(error).toBeInstanceOf(NotFoundError);
    expectMatches('getAutomation', error.body, '404');
  });

  it('a revoked key is an AuthenticationError', async () => {
    const bad = new AutoDM({ apiKey: 'adpk_invalid', ...(baseURL ? { baseURL } : {}), maxRetries: 0 });
    await expect(bad.automations.list()).rejects.toBeInstanceOf(AuthenticationError);
  });
});
