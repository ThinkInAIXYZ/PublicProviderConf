import assert from 'node:assert/strict';
import test from 'node:test';
import { ImpactRelayModel, mapImpactRelayModel } from './ImpactRelayProvider';
import { ModelType } from '../models/model-info';

test('maps a chat model from the public model list', () => {
  const model: ImpactRelayModel = {
    id: 'gemini-4-neon',
    display_name: 'Gemini 4 Neon',
    context_length: 1048576,
    max_output_tokens: 65536,
    capabilities: ['reasoning', 'vision', 'tools', 'audio'],
    architecture: {
      input_modalities: ['text', 'image', 'audio'],
      output_modalities: ['text'],
    },
  };

  const mapped = mapImpactRelayModel(model);
  assert.ok(mapped);
  assert.equal(mapped.id, 'gemini-4-neon');
  assert.equal(mapped.name, 'Gemini 4 Neon');
  assert.equal(mapped.type, ModelType.Chat);
  assert.equal(mapped.contextLength, 1048576);
  assert.equal(mapped.maxTokens, 65536);
  assert.equal(mapped.vision, true);
  assert.equal(mapped.functionCall, true);
  assert.equal(mapped.reasoning, true);
  assert.deepEqual(mapped.modalities, { input: ['text', 'image', 'audio'], output: ['text'] });
});

test('keeps text-only input for models without vision', () => {
  const mapped = mapImpactRelayModel({
    id: 'beam-1-free',
    display_name: 'Beam 1 (free)',
    context_length: 1048576,
    max_output_tokens: 131072,
    capabilities: ['reasoning', 'tools'],
    architecture: { input_modalities: ['text'], output_modalities: ['text'] },
  });

  assert.ok(mapped);
  assert.equal(mapped.vision, false);
  assert.deepEqual(mapped.modalities, { input: ['text'], output: ['text'] });
});

test('falls back to the id as name and caps the output limit at the context length', () => {
  const mapped = mapImpactRelayModel({
    id: 'some-model',
    context_length: 200000,
    max_output_tokens: 512000,
    capabilities: ['vision'],
  });

  assert.ok(mapped);
  assert.equal(mapped.name, 'some-model');
  assert.equal(mapped.contextLength, 200000);
  assert.equal(mapped.maxTokens, 200000);
  assert.equal(mapped.functionCall, false);
  assert.equal(mapped.reasoning, false);
  assert.deepEqual(mapped.modalities, { input: ['text', 'image'], output: ['text'] });
});

test('skips models without text output, an id or a context length', () => {
  assert.equal(
    mapImpactRelayModel({
      id: 'image-model',
      context_length: 32000,
      max_output_tokens: 4096,
      architecture: { input_modalities: ['text'], output_modalities: ['image'] },
    }),
    null,
  );
  assert.equal(mapImpactRelayModel({ id: ' ', context_length: 1000 }), null);
  assert.equal(mapImpactRelayModel({ id: 'no-limits' }), null);
});
