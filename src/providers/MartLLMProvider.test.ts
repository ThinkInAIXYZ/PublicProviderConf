import assert from 'node:assert/strict';
import test from 'node:test';
import { MARTLLM_DEFAULT_MAX_TOKENS, MartLLMModel, MartLLMProvider, mapMartLLMModel } from './MartLLMProvider';
import { ModelType } from '../models/model-info';

test('maps a chat model from the public model list', () => {
  const model: MartLLMModel = {
    id: 'deepseek/deepseek-v4.1-flash',
    display_name: 'DeepSeek V4.1 Flash',
    available: true,
    context_length: 1048576,
    max_output_tokens: 384000,
    supports_tools: true,
    supports_reasoning: true,
    supports_vision: true,
    architecture: { input_modalities: ['text', 'image'], output_modalities: ['text'] },
  };

  const mapped = mapMartLLMModel(model);
  assert.ok(mapped);
  assert.equal(mapped.id, 'deepseek/deepseek-v4.1-flash');
  assert.equal(mapped.name, 'DeepSeek V4.1 Flash');
  assert.equal(mapped.type, ModelType.Chat);
  assert.equal(mapped.contextLength, 1048576);
  assert.equal(mapped.maxTokens, 384000);
  assert.equal(mapped.vision, true);
  assert.equal(mapped.functionCall, true);
  assert.equal(mapped.reasoning, true);
  assert.equal(mapped.attachment, undefined);
  assert.deepEqual(mapped.modalities, { input: ['text', 'image'], output: ['text'] });
});

test('keeps file input as an attachment, not a modality', () => {
  const mapped = mapMartLLMModel({
    id: 'google/gemini-3-6-flash',
    display_name: 'Gemini 3.6 Flash',
    context_length: 1000000,
    max_output_tokens: 65536,
    supports_tools: true,
    supports_reasoning: true,
    supports_vision: true,
    architecture: { input_modalities: ['text', 'image', 'video', 'audio', 'file'], output_modalities: ['text'] },
  });

  assert.ok(mapped);
  assert.equal(mapped.attachment, true);
  assert.deepEqual(mapped.modalities, { input: ['text', 'image', 'video', 'audio'], output: ['text'] });
});

test('uses the default output limit when none is given, capped at the context length', () => {
  const mapped = mapMartLLMModel({
    id: 'google/gemini-3-flash-thinking',
    display_name: 'Gemini 3 Flash Thinking',
    context_length: 1048576,
    max_output_tokens: null,
    supports_tools: false,
    supports_reasoning: false,
    supports_vision: false,
    architecture: { input_modalities: ['text'], output_modalities: ['text'] },
  });

  assert.ok(mapped);
  assert.equal(mapped.maxTokens, MARTLLM_DEFAULT_MAX_TOKENS);
  assert.equal(mapped.vision, false);
  assert.equal(mapped.functionCall, false);
  assert.equal(mapped.reasoning, false);
  assert.deepEqual(mapped.modalities, { input: ['text'], output: ['text'] });

  const small = mapMartLLMModel({ id: 'small', context_length: 4096, max_output_tokens: 65536 });
  assert.ok(small);
  assert.equal(small.name, 'small');
  assert.equal(small.maxTokens, 4096);
});

test('skips unavailable, non-text and incomplete entries', () => {
  assert.equal(mapMartLLMModel({ id: 'openai/gpt-5.1', available: false, context_length: 400000 }), null);
  assert.equal(
    mapMartLLMModel({
      id: 'image-model',
      context_length: 32000,
      architecture: { input_modalities: ['text'], output_modalities: ['image'] },
    }),
    null,
  );
  assert.equal(mapMartLLMModel({ id: ' ', context_length: 1000 }), null);
  assert.equal(mapMartLLMModel({ id: 'no-context' }), null);
});

test('propagates request failures instead of returning an empty list', async () => {
  const provider = new MartLLMProvider('https://api.martllm.com/v1/models');
  (provider as unknown as { client: { get: () => Promise<never> } }).client = {
    get: async () => {
      throw new Error('Request failed with status code 500');
    },
  };

  await assert.rejects(provider.fetchModels(), /Failed to fetch MartLLM models: Request failed with status code 500/);
});

test('rejects a response without a data array instead of returning an empty list', async () => {
  const provider = new MartLLMProvider('https://api.martllm.com/v1/models');
  (provider as unknown as { client: { get: () => Promise<{ data: unknown }> } }).client = {
    get: async () => ({ data: {} }),
  };

  await assert.rejects(provider.fetchModels(), /Failed to fetch MartLLM models: response has no data array/);
});
