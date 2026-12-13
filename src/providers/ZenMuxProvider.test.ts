import assert from 'node:assert/strict';
import test from 'node:test';
import { createModelsDevModel } from '../models/models-dev';
import { mergeProviderWithTemplate } from '../templates/models-dev-template-manager';
import { ZenMuxProvider } from './ZenMuxProvider';

test('uses ZenMux token limits ahead of matched provider limits', async () => {
  const argon = 'google/gemini-4-argon';
  const explicit = 'vendor/explicit';
  const missingContext = 'vendor/missing-context';
  const reportedContext = 'vendor/reported-context';
  const fallback = 'vendor/fallback';
  const rawOnly = 'vendor/raw-only';
  const data = [
    { id: argon, context_length: 1048576, max_tokens: '65,536' },
    { id: explicit, max_output_tokens: 16384, max_tokens: 8192 },
    { id: missingContext, max_output_tokens: 100000 },
    { id: reportedContext, context_length: 65536, max_output_tokens: 100000 },
    { id: fallback, context_length: 0, max_output_tokens: 'invalid', max_tokens: -1 },
    { id: rawOnly, context_length: 8192, max_output_tokens: 0, max_tokens: 4096 },
  ];
  const provider = new ZenMuxProvider(
    `data:application/json,${encodeURIComponent(JSON.stringify({ data }))}`,
    {
      providers: [{
        id: 'vercel',
        name: 'Vercel AI Gateway',
        models: [
          { id: argon, name: 'Gemini 4 Argon', limit: { context: 1000000, output: 1000000 }, tool_call: true },
          { id: explicit, name: 'Explicit', limit: { context: 32768, output: 4096 } },
          { id: missingContext, name: 'Missing context', limit: { context: 65536, output: 8192 } },
          { id: reportedContext, name: 'Reported context', limit: { context: 131072, output: 8192 } },
          { id: fallback, name: 'Fallback', limit: { context: 65536, output: 2048 } },
        ],
      }],
    },
  );

  const models = (await provider.fetchModels()).map(createModelsDevModel);
  assert.deepEqual(models.map(model => [model.id, model.limit?.context, model.limit?.output]), [
    [argon, 1048576, 65536],
    [explicit, 32768, 16384],
    [missingContext, 100000, 100000],
    [reportedContext, 65536, 65536],
    [fallback, 65536, 2048],
    [rawOnly, 8192, 4096],
  ]);
  assert.equal(models[0].tool_call, true);
});

test('live ZenMux model fields win before and after a manual template merge', async () => {
  const qwen = 'qwen/qwen3-vl-plus';
  const m2 = 'minimax/minimax-m2';
  const template = {
    id: 'zenmux',
    name: 'ZenMux',
    models: [
      {
        id: qwen, name: 'Qwen', type: 'image-generation',
        modalities: { input: ['text', 'image'], output: ['image'] },
        tool_call: true,
      },
      {
        id: m2, name: 'M2', tool_call: true, reasoning: { supported: false },
        cost: { input: 0.2, output: 1, cache_read: 0.03 },
        limit: { context: 1000000, output: 500000 },
      },
    ],
  };
  const price = (value: number) => ({ value, unit: 'perMTokens', currency: 'USD' });
  const data = [
    { id: qwen, input_modalities: ['text', 'image', 'video'], output_modalities: ['text'],
      capabilities: { tool_calling: false, attachments: false } },
    { id: m2, context_length: 204800, max_tokens: 128000,
      capabilities: { reasoning: true },
      pricings: { prompt: [price(0.3), price(0.6)], completion: [price(1.2)], input_cache_write: [price(0.375)] } },
  ];
  const endpoint = `data:application/json,${encodeURIComponent(JSON.stringify({ data }))}`;
  const models = (await new ZenMuxProvider(endpoint, { providers: [template] }).fetchModels())
    .map(createModelsDevModel);
  const live = { id: 'zenmux', name: 'ZenMux', models };
  for (const actual of [live, mergeProviderWithTemplate(live, template, { preferProviderModels: true })]) {
    assert.deepEqual(actual.models[0].modalities, { input: ['text', 'image', 'video'], output: ['text'] });
    assert.equal(actual.models[0].type, 'chat');
    assert.equal(actual.models[0].tool_call, false);
    assert.equal(actual.models[0].attachment, false);

    assert.deepEqual(actual.models[1].cost, {
      input: 0.3, output: 1.2, cache_read: 0.03, cache_write: 0.375,
    });
    assert.equal(actual.models[1].tool_call, true, 'absence must not clear the fallback');
    const reasoning = actual.models[1].reasoning;
    assert.equal(typeof reasoning === 'object' ? reasoning.supported : reasoning, true);
    assert.equal(actual.models[1].limit?.context, 204800);
    assert.equal(actual.models[1].limit?.output, 128000);
  }
});
