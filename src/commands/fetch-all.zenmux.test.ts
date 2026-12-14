import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import * as config from '../config/app-config';
import { type ModelsDevProvider, providersToRecord, type ModelsDevApiResponse } from '../models/models-dev';
import { fetchAllProviders } from './fetch-all';
import * as shared from './models-dev-shared';
import * as volcengine from './volcengine-sync';

test('writes ZenMux authoritative capabilities and missing-field fallbacks to both catalogs', async t => {
  const fallback = 'vendor/partial-free';
  const replaced = 'vendor/vision-text';
  const disabled = 'openai/gpt-5.6';
  const unknown = 'vendor/unknown';
  const data = [
    { id: fallback, output_modalities: ['text'], max_output_tokens: 100000 },
    { id: replaced, output_modalities: ['text'] },
    { id: disabled, capabilities: { tool_calling: false, reasoning: false }, input_modalities: ['text'] },
    { id: unknown, output_modalities: ['text'] },
  ];
  const template: ModelsDevProvider = {
    id: 'zenmux',
    name: 'ZenMux',
    models: [
      { id: fallback, name: 'Partial', tool_call: true, reasoning: true,
        modalities: { input: ['text', 'image'], output: ['image'] } },
      { id: disabled, name: 'Disabled', tool_call: true, reasoning: true,
        interleaved: { field: 'reasoning_content' } },
    ],
  };
  // The canonical model wins the alias score over the -free template id,
  // so the missing input/flags need the later, exact-id template fallback.
  const base: ModelsDevProvider = {
    id: 'models-source',
    name: 'Models source',
    models: [
      { id: 'vendor/partial', name: 'Partial canonical',
        limit: { context: 65536, output: 8192 }, modalities: { output: ['image'] } },
      { id: replaced, name: 'Text only',
        modalities: { input: ['text'], output: ['image'] } },
    ],
  };
  t.mock.method(config, 'loadConfig', () => ({
    providers: {
      zenmux: {
        apiUrl: `data:application/json,${encodeURIComponent(JSON.stringify({ data }))}`,
        getApiKey: () => undefined,
      },
    },
  }));
  t.mock.method(shared, 'loadBaseContext', async (): Promise<shared.BaseContext> => ({
    baseDataWithTemplates: { providers: [base, template] },
    templatesById: new Map([[template.id, template]]),
    existingProviderIds: new Set([base.id, template.id]),
    exclusionSources: { modelsDev: new Set([base.id]), templates: new Set([template.id]) },
  }));
  t.mock.method(shared, 'createProvidersFromConfig', () => []);
  t.mock.method(shared, 'loadAihubmixFallback', async () => null);
  t.mock.method(volcengine, 'syncVolcengineOutput', async () => ({
    success: true, providerWritten: false, aggregatedWritten: false,
  }));

  const directory = await mkdtemp(join(tmpdir(), 'zenmux-catalog-test-'));
  try {
    await fetchAllProviders(directory);
    const provider = JSON.parse(await readFile(join(directory, 'zenmux.json'), 'utf8')) as ModelsDevProvider;
    const all = JSON.parse(await readFile(join(directory, 'all.json'), 'utf8')) as ModelsDevApiResponse;
    const aggregate = providersToRecord(all.providers).zenmux;
    assert.deepEqual(provider.models, aggregate.models);
    const byId = Object.fromEntries(provider.models.map(model => [model.id, model]));
    assert.deepEqual(byId[fallback].modalities, { input: ['text', 'image'], output: ['text'] });
    assert.equal(byId[fallback].type, 'chat');
    assert.equal(byId[fallback].vision, true);
    assert.equal(byId[fallback].tool_call, true);
    assert.equal((byId[fallback].reasoning as { supported?: boolean }).supported, true);
    assert.equal(byId[fallback].limit?.context, 100000);
    assert.equal(byId[fallback].limit?.output, 100000);

    assert.deepEqual(byId[replaced].modalities, { input: ['text'], output: ['text'] });
    assert.equal(byId[replaced].vision, false);

    assert.equal(byId[disabled].tool_call, false);
    assert.deepEqual(byId[disabled].reasoning, { supported: false });
    assert.equal(byId[disabled].interleaved, undefined);
    assert.equal(byId[disabled].extra_capabilities?.reasoning, undefined);

    assert.equal(byId[unknown].tool_call, undefined);
    assert.equal(byId[unknown].reasoning, undefined);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
