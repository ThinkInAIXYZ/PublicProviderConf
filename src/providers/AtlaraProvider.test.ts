import assert from 'node:assert/strict';
import test from 'node:test';
import { ATLARA_DEFAULT_MAX_TOKENS, AtlaraModel, AtlaraProvider, mapAtlaraModel } from './AtlaraProvider';
import { ModelType } from '../models/model-info';

test('maps an open chat model from the public catalogue', () => {
  const model: AtlaraModel = {
    model_id: 'DeepSeek-V4.1-Flash',
    capabilities: ['chat', 'vision', 'tool_use', 'code', 'reasoning', 'json_mode'],
    context_window: 1000000,
    type: 'open',
  };

  const mapped = mapAtlaraModel(model);
  assert.ok(mapped);
  assert.equal(mapped.id, 'DeepSeek-V4.1-Flash');
  assert.equal(mapped.name, 'DeepSeek-V4.1-Flash');
  assert.equal(mapped.type, ModelType.Chat);
  assert.equal(mapped.contextLength, 1000000);
  assert.equal(mapped.maxTokens, ATLARA_DEFAULT_MAX_TOKENS);
  assert.equal(mapped.vision, true);
  assert.equal(mapped.functionCall, true);
  assert.equal(mapped.reasoning, true);
  assert.equal(mapped.openWeights, true);
  assert.deepEqual(mapped.modalities, { input: ['text', 'image'], output: ['text'] });
});

test('keeps text-only input for models without vision and caps the output at the context', () => {
  const mapped = mapAtlaraModel({
    model_id: 'LFM2.5',
    capabilities: ['chat'],
    context_window: 4096,
    type: 'open',
  });

  assert.ok(mapped);
  assert.equal(mapped.vision, false);
  assert.equal(mapped.functionCall, false);
  assert.equal(mapped.reasoning, false);
  assert.equal(mapped.maxTokens, 4096);
  assert.deepEqual(mapped.modalities, { input: ['text'], output: ['text'] });
});

test('marks proprietary models as not open-weight', () => {
  const mapped = mapAtlaraModel({
    model_id: 'claude-haiku-5.5',
    capabilities: ['chat', 'vision', 'tool_use', 'reasoning'],
    context_window: 200000,
    type: 'prop',
  });

  assert.ok(mapped);
  assert.equal(mapped.openWeights, false);
});

test('skips non-chat, deprecated and incomplete entries', () => {
  assert.equal(
    mapAtlaraModel({ model_id: 'black-forest-labs/flux.2-klein-4b', capabilities: ['image_generation'], type: 'image' }),
    null,
  );
  assert.equal(
    mapAtlaraModel({ model_id: 'Sonnet-5', capabilities: ['chat'], context_window: 1000000, deprecated: true }),
    null,
  );
  assert.equal(mapAtlaraModel({ model_id: ' ', capabilities: ['chat'], context_window: 1000 }), null);
  assert.equal(mapAtlaraModel({ model_id: 'no-context', capabilities: ['chat'] }), null);
});

test('propagates request failures instead of returning an empty catalogue', async () => {
  const provider = new AtlaraProvider('https://api.atlara.ai/v1/model-catalogue');
  (provider as unknown as { client: { get: () => Promise<never> } }).client = {
    get: async () => {
      throw new Error('Request failed with status code 500');
    },
  };

  await assert.rejects(provider.fetchModels(), /Failed to fetch Atlara models: Request failed with status code 500/);
});
