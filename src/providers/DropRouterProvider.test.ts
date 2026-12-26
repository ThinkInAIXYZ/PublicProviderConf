import assert from 'node:assert/strict';
import test from 'node:test';
import { DropRouterModel, DropRouterProvider, mapDropRouterModel } from './DropRouterProvider';
import { ModelType } from '../models/model-info';

const chatModel: DropRouterModel = {
  id: 'deepseek-v4.1-flash',
  name: 'DeepSeek V4.1 Flash',
  type: 'chat',
  status: 'live',
  context_length: 128000,
  capabilities: {
    max_output_tokens: 128000,
    tools: true,
    settings: { reasoning_effort: ['none', 'low', 'high', 'max'] },
  },
};

test('maps a live chat model from the public list', () => {
  const mapped = mapDropRouterModel(chatModel);
  assert.ok(mapped);
  assert.equal(mapped.id, 'deepseek-v4.1-flash');
  assert.equal(mapped.name, 'DeepSeek V4.1 Flash');
  assert.equal(mapped.type, ModelType.Chat);
  assert.equal(mapped.contextLength, 128000);
  assert.equal(mapped.maxTokens, 128000);
  assert.equal(mapped.vision, false);
  assert.equal(mapped.functionCall, true);
  assert.equal(mapped.reasoning, true);
  assert.deepEqual(mapped.modalities, { input: ['text'], output: ['text'] });
});

test('caps the output at the context and reads optional capabilities', () => {
  const mapped = mapDropRouterModel({
    id: 'example',
    type: 'chat',
    context_length: 32768,
    capabilities: { max_output_tokens: 128000, input_modalities: ['text', 'image'] },
  });
  assert.ok(mapped);
  assert.equal(mapped.name, 'example');
  assert.equal(mapped.maxTokens, 32768);
  assert.equal(mapped.vision, true);
  assert.equal(mapped.functionCall, false);
  assert.equal(mapped.reasoning, false);
  assert.deepEqual(mapped.modalities?.input, ['text', 'image']);
});

test('skips image, video, embedding, inactive and incomplete entries', () => {
  assert.equal(mapDropRouterModel({ ...chatModel, type: 'image' }), null);
  assert.equal(mapDropRouterModel({ ...chatModel, type: 'video' }), null);
  // Embedding rows have no `type`.
  assert.equal(mapDropRouterModel({ ...chatModel, type: undefined }), null);
  assert.equal(mapDropRouterModel({ ...chatModel, status: 'paused' }), null);
  assert.equal(mapDropRouterModel({ ...chatModel, id: ' ' }), null);
  assert.equal(mapDropRouterModel({ ...chatModel, context_length: undefined }), null);
  assert.equal(mapDropRouterModel({ ...chatModel, capabilities: null }), null);
});

test('propagates request failures instead of returning an empty catalogue', async () => {
  const provider = new DropRouterProvider('https://droprouter.com/v1/models');
  (provider as unknown as { client: { get: () => Promise<never> } }).client = {
    get: async () => {
      throw new Error('Request failed with status code 500');
    },
  };

  await assert.rejects(provider.fetchModels(), /Failed to fetch DropRouter models: Request failed with status code 500/);
});

test('rejects a response without a data array and accepts an empty one', async () => {
  const provider = new DropRouterProvider('https://droprouter.com/v1/models');
  const respondWith = (data: unknown) => {
    (provider as unknown as { client: { get: () => Promise<unknown> } }).client = {
      get: async () => ({ data }),
    };
  };

  for (const body of [{}, { data: null }, { data: {} }, null, '<html></html>']) {
    respondWith(body);
    await assert.rejects(
      provider.fetchModels(),
      /Failed to fetch DropRouter models: the response has no "data" array/,
    );
  }

  respondWith({ data: [] });
  assert.deepEqual(await provider.fetchModels(), []);
});
