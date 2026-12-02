import assert from 'node:assert/strict';
import test from 'node:test';
import { createModelInfo, ModelType } from '../models/model-info';
import { createProviderInfo } from '../models/provider-info';
import { JsonValidator } from '../output/json-validator';
import { applyReasoningPortraits, createModelsDevProvider } from '../models/models-dev';
import { CustomProvider } from '../providers/CustomProvider';
import { synthesizeCustomProvider } from './synthesizeCustomProvider';
import type {
  CustomProviderSeedCatalog,
  ModelsAdapter,
  SourceDiscoveryResult,
} from './types';

const API_KEY_ENVS = [
  'OPENAI_API_KEY',
  'ANTHROPIC_API_KEY',
  'GEMINI_API_KEY',
  'MOONSHOT_API_KEY',
  'DEEPSEEK_API_KEY',
];

async function withoutApiKeys<T>(callback: () => Promise<T>): Promise<T> {
  const previous = new Map<string, string | undefined>();
  for (const envName of API_KEY_ENVS) {
    previous.set(envName, process.env[envName]);
    delete process.env[envName];
  }

  try {
    return await callback();
  } finally {
    for (const [envName, value] of previous) {
      if (value === undefined) {
        delete process.env[envName];
      } else {
        process.env[envName] = value;
      }
    }
  }
}

test('custom provider exposes the expected id and display name', () => {
  const provider = new CustomProvider();

  assert.equal(provider.providerId(), 'custom-provider');
  assert.equal(provider.providerName(), 'custom provider');
});

test('uses official doc-derived seeds when API keys are missing', async () => {
  await withoutApiKeys(async () => {
    const result = await synthesizeCustomProvider();

    assert.equal(result.models.length, result.catalog.maxModels);
    assert.equal(result.models.length, 67);
    assert.deepEqual(
      new Set(result.models.map(model => model.id)),
      new Set(result.catalog.sources.flatMap(source => source.models.map(model => model.id))),
    );
    assert.deepEqual(
      result.summaries.map(summary => [summary.displayName, summary.selected]),
      [
        ['OpenAI', 13],
        ['Anthropic', 10],
        ['Gemini', 10],
        ['Kimi', 7],
        ['DeepSeek', 4],
        ['Zhipu', 6],
        ['MiniMax', 4],
        ['StepFun', 5],
        ['Qwen', 8],
      ],
    );
    assert.equal(
      result.summaries.every(summary => summary.status === 'seed'),
      true,
    );
    const selectedIds = new Set(result.models.map(model => model.id));
    for (const id of ['gpt-5.5', 'claude-fable-5-1', 'kimi-k2.5', 'gemini-3.5-flash', 'gemini-3.5-flash-lite']) {
      assert.ok(selectedIds.has(id), `Missing compatibility model: ${id}`);
    }
    for (const id of [
      'gpt-5.4', 'gpt-5.4-pro', 'gpt-5.4-mini', 'gpt-5.4-nano', 'gpt-5.3-codex',
      'gemini-2.5-pro', 'kimi-k2-thinking', 'glm-5.1', 'glm-5', 'glm-5v-turbo', 'glm-4.7',
      'MiniMax-M2.5', 'MiniMax-M2.5-highspeed',
    ]) {
      assert.equal(selectedIds.has(id), false, `Retired selection is still present: ${id}`);
    }
  });
});

test('creates valid normalized model cards in the provider output shape', async () => {
  await withoutApiKeys(async () => {
    const result = await synthesizeCustomProvider();
    const seededDeepSeekFlash = result.models.find(item => item.id === 'deepseek-flash');
    const seededGpt6Astra = result.models.find(item => item.id === 'gpt-6-astra');
    const seededGpt61Sol = result.models.find(item => item.id === 'gpt-6.1-sol');
    const seededClaudeFable51 = result.models.find(item => item.id === 'claude-fable-5-1');
    const seededGemini38Flash = result.models.find(item => item.id === 'gemini-3.8-flash');
    const seededQwen37Flash = result.models.find(item => item.id === 'qwen3.7-flash');
    const seededStep5Preview = result.models.find(item => item.id === 'step-5-preview');
    const seededGlm53FlashX = result.models.find(item => item.id === 'glm-5.3-flashx');
    const seededDeepSeekV4Flash = result.models.find(item => item.id === 'deepseek-v4-flash');
    const seededDeepSeekV4FlashVision = result.models.find(
      item => item.id === 'deepseek-v4-flash-vision-exp',
    );
    const seededDeepSeekV4Pro = result.models.find(item => item.id === 'deepseek-v4-pro');
    const seededKimiK25 = result.models.find(item => item.id === 'kimi-k2.5');
    const providerInfo = createProviderInfo(
      'custom-provider',
      'custom provider',
      result.models,
      { lastUpdated: new Date(result.catalog.updatedAt) },
    );

    JsonValidator.validateProviderInfo(providerInfo);

    const provider = createModelsDevProvider(providerInfo);
    const model = provider.models.find(item => item.id === 'gpt-5.5');
    const gpt55 = provider.models.find(item => item.id === 'gpt-5.5');
    const gpt56 = provider.models.find(item => item.id === 'gpt-5.6');
    const gpt56Sol = provider.models.find(item => item.id === 'gpt-5.6-sol');
    const gpt56Terra = provider.models.find(item => item.id === 'gpt-5.6-terra');
    const gpt56Luna = provider.models.find(item => item.id === 'gpt-5.6-luna');
    const gpt61Sol = provider.models.find(item => item.id === 'gpt-6.1-sol');
    const deepSeekV4Flash = provider.models.find(item => item.id === 'deepseek-v4-flash');
    const deepSeekV4FlashVision = provider.models.find(
      item => item.id === 'deepseek-v4-flash-vision-exp',
    );
    const deepSeekV4 = provider.models.find(item => item.id === 'deepseek-v4-pro');
    const deepSeekChat = provider.models.find(item => item.id === 'deepseek-chat');
    const claudeOpus5 = provider.models.find(item => item.id === 'claude-opus-5');
    const gemini36Flash = provider.models.find(item => item.id === 'gemini-3.6-flash');
    const kimiK3 = provider.models.find(item => item.id === 'kimi-k3');
    const glm52 = provider.models.find(item => item.id === 'glm-5.2');
    const miniMaxM3 = provider.models.find(item => item.id === 'MiniMax-M3');
    const providerData = { providers: { [provider.id]: provider } };

    assert.deepEqual(
      seededDeepSeekV4Flash?.extraCapabilities?.reasoning?.effort_options,
      ['low', 'high', 'max'],
    );
    assert.equal(seededDeepSeekV4FlashVision?.vision, true);
    assert.equal(seededDeepSeekV4FlashVision?.attachment, true);
    assert.deepEqual(
      seededDeepSeekV4FlashVision?.extraCapabilities?.reasoning?.effort_options,
      ['low', 'high', 'max'],
    );
    assert.deepEqual(
      seededDeepSeekV4Pro?.extraCapabilities?.reasoning?.effort_options,
      ['low', 'high', 'max'],
    );
    assert.equal(seededKimiK25?.extraCapabilities?.reasoning?.default_enabled, true);
    assert.equal(seededKimiK25?.metadata?.lifecycle, 'legacy');
    assert.equal(seededKimiK25?.metadata?.apiStatus, 'retired');
    assert.equal(seededKimiK25?.metadata?.officialSunsetDate, '2026-08-31');

    applyReasoningPortraits(providerData);
    const miniMaxM27 = provider.models.find(item => item.id === 'MiniMax-M2.7');

    assert.equal(provider.id, 'custom-provider');
    assert.equal(provider.name, 'custom provider');
    assert.equal(gpt55?.metadata?.apiStatus, 'active');
    assert.equal(gpt55?.metadata?.lifecycle, 'active');
    assert.equal(gpt55?.extra_capabilities?.reasoning?.effort_options?.includes('xhigh'), true);
    assert.ok(gpt56);
    assert.ok(gpt56Sol);
    assert.ok(gpt56Terra);
    assert.ok(gpt56Luna);
    assert.ok(gpt61Sol);
    assert.deepEqual(gpt61Sol?.reasoning_options, [
      { type: 'effort', values: ['low', 'medium', 'high', 'xhigh', 'max'] },
    ]);
    assert.equal(gpt61Sol?.extra_capabilities?.reasoning?.effort, 'medium');

    const {
      id: _gpt56Id,
      name: _gpt56Name,
      display_name: _gpt56DisplayName,
      metadata: _gpt56Metadata,
      ...gpt56Comparable
    } = gpt56;
    const {
      id: _gpt56SolId,
      name: _gpt56SolName,
      display_name: _gpt56SolDisplayName,
      metadata: _gpt56SolMetadata,
      ...gpt56SolComparable
    } = gpt56Sol;

    assert.deepEqual(gpt56Comparable, gpt56SolComparable);
    assert.equal(gpt56.metadata?.pricingValidUntil, '2026-11-21');
    assert.equal(gpt56Sol.metadata?.pricingValidUntil, '2026-11-21');
    assert.equal(gpt56.cost?.input, 4);
    assert.equal(gpt56.cost?.output, 20);
    assert.equal(gpt56.cost?.cache_read, 0.4);
    assert.equal(gpt56.cost?.cache_write, 5);
    for (const gpt56Model of [gpt56, gpt56Sol, gpt56Terra, gpt56Luna]) {
      assert.deepEqual(gpt56Model.extra_capabilities?.reasoning?.effort_options, [
        'none',
        'low',
        'medium',
        'high',
        'xhigh',
        'max',
      ]);
      assert.equal(gpt56Model.extra_capabilities?.reasoning?.effort, 'medium');
      assert.equal(gpt56Model.metadata?.lifecycle, 'active');
    }
    assert.equal(model?.type, 'chat');
    assert.equal(model?.tool_call, true);
    assert.equal(model?.structured_output, true);
    assert.equal(model?.vision, true);
    assert.equal(model?.limit?.context, 1050000);
    assert.equal(model?.limit?.output, 128000);
    assert.equal(model?.metadata?.sourceProvider, 'openai');
    assert.equal(deepSeekV4?.limit?.context, 1000000);
    assert.equal(deepSeekV4?.limit?.output, 384000);
    assert.equal(deepSeekV4?.cost?.input, 1.32);
    assert.equal(deepSeekV4?.cost?.output, 3.96);
    assert.equal(deepSeekV4?.cost?.reasoning, 3.96);
    assert.equal(deepSeekV4?.cost?.cache_read, 0.044);
    assert.equal(deepSeekV4?.metadata?.pricingBasis, 'peak');
    assert.equal(deepSeekV4?.open_weights, true);
    assert.deepEqual(deepSeekV4Flash?.reasoning_options, [
      { type: 'toggle', values: undefined },
      { type: 'effort', values: ['low', 'high', 'max'] },
    ]);
    assert.equal(deepSeekV4FlashVision?.vision, true);
    assert.equal(deepSeekV4FlashVision?.attachment, true);
    assert.deepEqual(deepSeekV4FlashVision?.modalities?.input, ['text', 'image']);
    assert.deepEqual(deepSeekV4FlashVision?.reasoning_options, [
      { type: 'toggle', values: undefined },
      { type: 'effort', values: ['low', 'high', 'max'] },
    ]);
    assert.deepEqual(deepSeekV4?.reasoning_options, [
      { type: 'toggle', values: undefined },
      { type: 'effort', values: ['low', 'high', 'max'] },
    ]);
    assert.deepEqual(deepSeekV4Flash?.extra_capabilities?.reasoning?.effort_options, [
      'low',
      'high',
      'max',
    ]);
    assert.deepEqual(deepSeekV4?.extra_capabilities?.reasoning?.effort_options, [
      'low',
      'high',
      'max',
    ]);
    assert.equal(deepSeekChat, undefined);
    assert.equal(seededDeepSeekFlash?.vision, true);
    assert.equal(seededDeepSeekFlash?.attachment, true);
    assert.equal(seededDeepSeekFlash?.cost?.input, 0.3);
    assert.equal(seededDeepSeekFlash?.cost?.output, 1.2);
    assert.equal(seededDeepSeekFlash?.cost?.cacheRead, 0.006);
    assert.equal(seededDeepSeekFlash?.metadata?.pricingBasis, 'peak');
    assert.deepEqual(seededDeepSeekFlash?.reasoningOptions, [
      { type: 'toggle', values: undefined },
      { type: 'effort', values: ['low', 'high', 'max'] },
    ]);
    assert.equal(seededGpt6Astra?.cost?.input, 10);
    assert.equal(seededGpt6Astra?.cost?.output, 50);
    assert.equal(seededGpt6Astra?.limit?.context, 1050000);
    assert.deepEqual(seededGpt6Astra?.extraCapabilities?.reasoning?.effort_options, [
      'low',
      'medium',
      'high',
      'xhigh',
      'max',
    ]);
    assert.equal(seededGpt61Sol?.cost?.input, 2);
    assert.equal(seededGpt61Sol?.cost?.output, 10);
    assert.equal(seededGpt61Sol?.cost?.cacheRead, 0.1);
    assert.equal(seededGpt61Sol?.limit?.context, 1050000);
    assert.equal(seededGpt61Sol?.limit?.output, 128000);
    assert.equal(seededGpt61Sol?.vision, true);
    assert.equal(seededGpt61Sol?.metadata?.lifecycle, 'active');
    assert.deepEqual(seededGpt61Sol?.extraCapabilities?.reasoning?.effort_options, [
      'low',
      'medium',
      'high',
      'xhigh',
      'max',
    ]);
    assert.equal(seededGpt61Sol?.extraCapabilities?.reasoning?.effort, 'medium');
    assert.equal(seededClaudeFable51?.cost?.cacheRead, 0.25);
    assert.equal(seededClaudeFable51?.limit?.context, 1000000);
    assert.equal(seededClaudeFable51?.metadata?.apiStatus, 'active');
    assert.equal(seededGemini38Flash?.cost?.input, 0.75);
    assert.equal(seededGemini38Flash?.metadata?.pricingValidUntil, '2026-12-31');
    assert.equal(seededQwen37Flash?.cost?.input, 0.03);
    assert.equal(seededQwen37Flash?.limit?.context, 1000000);
    assert.equal(seededStep5Preview?.cost?.input, 1);
    assert.equal(seededStep5Preview?.cost?.output, 2.7);
    assert.equal(seededStep5Preview?.cost?.cacheRead, 0.1);
    assert.equal(seededStep5Preview?.limit?.context, 1000000);
    assert.equal(seededStep5Preview?.limit?.output, 64000);
    assert.equal(seededStep5Preview?.vision, true);
    assert.equal(seededStep5Preview?.metadata?.lifecycle, 'preview');
    assert.deepEqual(
      seededStep5Preview?.extraCapabilities?.reasoning?.effort_options,
      ['low', 'medium', 'high'],
    );
    assert.equal(seededStep5Preview?.extraCapabilities?.reasoning?.effort, 'medium');
    assert.equal(seededGlm53FlashX?.cost?.input, 0.37);
    assert.equal(seededGlm53FlashX?.cost?.output, 1.25);
    assert.equal(seededGlm53FlashX?.cost?.cacheRead, 0.075);
    assert.equal(seededGlm53FlashX?.limit?.context, 1000000);
    assert.equal(seededGlm53FlashX?.limit?.output, 131072);
    assert.equal(seededGlm53FlashX?.vision, true);
    assert.ok(claudeOpus5);
    assert.ok(gemini36Flash);
    assert.equal(kimiK3?.limit?.context, 1048576);
    assert.equal(kimiK3?.limit?.output, 1048576);
    assert.equal(kimiK3?.extra_capabilities?.reasoning?.effort, 'max');
    assert.deepEqual(kimiK3?.reasoning_options, [
      { type: 'effort', values: ['low', 'high', 'max'] },
    ]);
    assert.equal(glm52?.limit?.context, 1000000);
    assert.equal(glm52?.limit?.output, 131072);
    assert.equal(glm52?.extra_capabilities?.reasoning?.effort_options?.includes('max'), true);
    assert.equal(miniMaxM3?.limit?.context, 1000000);
    assert.equal(miniMaxM3?.limit?.output, 524288);
    assert.equal(miniMaxM27?.extra_capabilities?.reasoning?.interleaved, true);
  });
});

test('preserves model-specific controls and modalities through normalization and portraits', async () => {
  await withoutApiKeys(async () => {
    const result = await synthesizeCustomProvider();
    const provider = createModelsDevProvider(createProviderInfo(
      'custom-provider', 'custom provider', result.models,
    ));
    applyReasoningPortraits({ providers: { [provider.id]: provider } });
    const getModel = (id: string) => {
      const model = provider.models.find(item => item.id === id);
      assert.ok(model, `Missing selected model: ${id}`);
      return model;
    };

    const gemini37 = getModel('gemini-3.7-flash');
    assert.equal(gemini37.extra_capabilities?.reasoning?.level, 'medium');
    assert.deepEqual(gemini37.extra_capabilities?.reasoning?.level_options, ['low', 'medium', 'high']);
    assert.deepEqual(gemini37.reasoning_options, [{ type: 'effort', values: ['low', 'medium', 'high'] }]);
    assert.equal(gemini37.release_date, '2026-08-13');
    assert.ok(getModel('gemini-3.8-flash').extra_capabilities?.reasoning?.level_options?.includes('minimal') === false);
    assert.ok(getModel('gemini-3.6-flash').extra_capabilities?.reasoning?.level_options?.includes('minimal'));
    assert.equal(getModel('gemini-3.6-flash').cost?.input, 0.75);
    assert.equal(getModel('gemini-3.6-flash').cost?.input_audio, undefined);

    const kimiCode = getModel('kimi-k2.7-code');
    const kimiHighspeed = getModel('kimi-k2.7-code-highspeed');
    for (const model of [kimiCode, kimiHighspeed]) {
      assert.equal(model.temperature, false);
      assert.equal(model.extra_capabilities?.reasoning?.mode, 'fixed');
      assert.equal(model.reasoning_options?.some(option => option.type === 'toggle') ?? false, false);
      assert.deepEqual(model.modalities?.input, ['text', 'image', 'video']);
    }
    assert.equal(kimiCode.cost?.input, 0.95);
    assert.equal(kimiHighspeed.cost?.input, 1.9);
    assert.equal(kimiCode.cost?.output, 4);
    assert.equal(kimiHighspeed.cost?.output, 8);
    assert.equal(kimiCode.release_date, '2026-06-12');
    assert.equal(kimiHighspeed.release_date, undefined);
    assert.equal(getModel('kimi-k2.6').reasoning_options?.[0].type, 'toggle');

    for (const id of ['glm-5.3', 'glm-5.3-flash']) {
      const model = getModel(id);
      assert.equal(model.limit?.context, 1000000);
      assert.equal(model.limit?.output, 131072);
      assert.equal(model.extra_capabilities?.reasoning?.effort, 'max');
      assert.equal(model.cost?.cache_write, 0);
      assert.deepEqual(model.reasoning_options, [{ type: 'effort', values: ['low', 'high', 'max'] }]);
    }
    assert.equal(getModel('glm-5.3').release_date, '2026-08-18');
    assert.equal(getModel('glm-5.3-flash').release_date, '2026-08-26');
    assert.equal(getModel('glm-5.3-flash').cost?.input, 0.15);
    assert.equal(getModel('glm-5.2').release_date, '2026-06-16');
    assert.equal(getModel('glm-5.3').vision, false);
    assert.equal(getModel('glm-5.3-flash').vision, true);
    assert.equal(getModel('glm-5.2').reasoning_options?.[0].type, 'toggle');

    const step37 = getModel('step-3.7-flash');
    const step35 = getModel('step-3.5-flash');
    const step35March = getModel('step-3.5-flash-2603');
    const step5 = getModel('step-5-preview');
    const glm53FlashX = getModel('glm-5.3-flashx');
    assert.deepEqual(step37.modalities?.input, ['text', 'image', 'video']);
    assert.equal(step37.extra_capabilities?.reasoning?.effort, 'medium');
    assert.deepEqual(step37.reasoning_options, [{ type: 'effort', values: ['low', 'medium', 'high'] }]);
    assert.deepEqual(step35March.reasoning_options, [{ type: 'effort', values: ['low', 'high'] }]);
    assert.equal(step35.reasoning_options, undefined);
    assert.equal(step35.vision, false);
    assert.deepEqual(step5.modalities?.input, ['text', 'image', 'video']);
    assert.equal(step5.vision, true);
    assert.equal(step5.tool_call, true);
    assert.equal(step5.structured_output, true);
    assert.equal(step5.limit?.context, 1000000);
    assert.equal(step5.limit?.output, 64000);
    assert.equal(step5.extra_capabilities?.reasoning?.effort, 'medium');
    assert.deepEqual(step5.extra_capabilities?.reasoning?.effort_options, ['low', 'medium', 'high']);
    assert.deepEqual(step5.reasoning_options, [{ type: 'effort', values: ['low', 'medium', 'high'] }]);
    assert.equal(glm53FlashX.vision, true);
    assert.deepEqual(glm53FlashX.modalities?.input, ['text', 'image', 'video', 'file']);
    assert.equal(glm53FlashX.extra_capabilities?.reasoning?.effort, 'max');
    assert.deepEqual(glm53FlashX.reasoning_options, [{ type: 'effort', values: ['low', 'high', 'max'] }]);

    for (const id of ['qwen3.8-max', 'qwen3.7-plus', 'qwen3.8-flash', 'qwen3.7-flash']) {
      const model = getModel(id);
      assert.equal(model.limit?.context, 1000000);
      assert.equal(model.limit?.output, 131072);
      assert.equal(model.vision, true);
      assert.equal(model.extra_capabilities?.reasoning?.budget?.max, 262144);
    }
    for (const id of ['qwen3.8-max', 'qwen3.8-flash']) {
      const model = getModel(id);
      const portrait = model.extra_capabilities?.reasoning;
      assert.equal(portrait?.mode, 'effort');
      assert.equal(portrait?.effort, 'xhigh');
      assert.deepEqual(portrait?.effort_options, ['none', 'low', 'medium', 'xhigh']);
      assert.deepEqual(portrait?.budget, { min: 0, max: 262144, unit: 'tokens' });
      assert.deepEqual(
        model.reasoning_options?.find(option => option.type === 'effort')?.exclusive_with,
        ['budget'],
      );
      assert.deepEqual(
        model.reasoning_options?.map(option => option.type),
        ['toggle', 'budget', 'effort'],
      );
    }
    const omni = getModel('qwen3.8-omni-flash');
    assert.deepEqual(omni.extra_capabilities?.reasoning?.effort_options, ['none', 'low', 'medium', 'xhigh']);
    assert.equal(omni.extra_capabilities?.reasoning?.budget, undefined);
    assert.deepEqual(omni.reasoning_options?.[0].values, ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']);
    for (const id of ['qwen3.7-plus', 'qwen3.7-flash']) {
      const portrait = getModel(id).extra_capabilities?.reasoning;
      assert.equal(portrait?.mode, 'budget');
      assert.equal(portrait?.budget?.default, 262144);
      assert.equal(portrait?.effort_options, undefined);
      assert.deepEqual(
        getModel(id).reasoning_options?.map(option => option.type),
        ['toggle', 'budget'],
      );
    }
    for (const id of ['qwen3-coder-plus', 'qwen3-coder-flash', 'qwen3-coder-next']) {
      const model = getModel(id);
      assert.equal(model.vision, false);
      assert.deepEqual(model.reasoning, { supported: false });
      assert.equal(model.extra_capabilities?.reasoning?.supported, false);
      assert.equal(model.reasoning_options, undefined);
      assert.equal(model.tool_call, false);
      assert.equal(model.metadata?.lifecycle, 'legacy');
      assert.equal(model.limit?.output, 65536);
    }
    assert.equal(getModel('qwen3-coder-next').limit?.context, 262144);
  });
});

test('preserves October model limits, controls, and access restrictions in generated output', async () => {
  await withoutApiKeys(async () => {
    const result = await synthesizeCustomProvider();
    const provider = createModelsDevProvider(createProviderInfo(
      'custom-provider', 'custom provider', result.models,
    ));
    applyReasoningPortraits({ providers: { [provider.id]: provider } });
    const getModel = (id: string) => {
      const model = provider.models.find(item => item.id === id);
      assert.ok(model, `Missing selected model: ${id}`);
      return model;
    };

    const terra = getModel('gpt-6.1-terra');
    assert.equal(terra.limit?.context, 1050000);
    assert.equal(terra.limit?.input, 922000);
    assert.equal(terra.limit?.output, 128000);
    assert.equal(terra.cost?.cache_read, 0.05);
    assert.equal(terra.extra_capabilities?.reasoning?.effort, 'medium');
    assert.deepEqual(terra.extra_capabilities?.reasoning?.effort_options, [
      'none', 'low', 'medium', 'high', 'xhigh', 'max',
    ]);

    const sonnet = getModel('claude-sonnet-5-5');
    const haiku = getModel('claude-haiku-5-5');
    assert.equal(sonnet.reasoning_options?.some(option => option.type === 'toggle'), false);
    assert.equal(sonnet.extra_capabilities?.reasoning?.effort, 'high');
    assert.equal(sonnet.cost?.cache_read, 0.1);
    assert.equal(haiku.reasoning_options?.[0].type, 'toggle');
    assert.equal(haiku.extra_capabilities?.reasoning?.effort, 'medium');
    assert.equal(haiku.cost?.input, 0.1);
    assert.equal(haiku.metadata?.pricingBasis, 'input-up-to-100k');

    const argon = getModel('gemini-4-argon');
    assert.equal(argon.limit?.context, 1048576);
    assert.equal(argon.limit?.output, 65536);
    assert.equal(argon.temperature, false);
    assert.deepEqual(argon.extra_capabilities?.reasoning?.level_options, ['low', 'medium', 'high']);
    assert.equal(argon.extra_capabilities?.reasoning?.level, 'medium');
    assert.equal(argon.metadata?.pricingBasis, 'standard');
    assert.equal(argon.metadata?.pricingValidUntil, undefined);
    assert.deepEqual(argon.cost, { input: 4, output: 20, cache_read: 0.2 });
    assert.equal(argon.release_date, '2026-10-13');
    assert.deepEqual(argon.metadata?.availability, ['api', 'paid-tier']);

    for (const id of ['kimi-k3.1-pro', 'kimi-k3.1-pro-highspeed']) {
      const model = getModel(id);
      assert.equal(model.limit?.output, 1048576);
      assert.equal(model.temperature, false);
      assert.deepEqual(model.reasoning_options, [{ type: 'effort', values: ['low', 'high', 'max'] }]);
      assert.equal(model.cost, undefined);
      assert.equal(model.open_weights, undefined);
    }
    assert.equal(getModel('kimi-k2.6').metadata?.plannedRetirement, '2026-12');
    for (const id of ['deepseek-v4-flash', 'deepseek-v4-flash-vision-exp']) {
      const model = getModel(id);
      assert.equal(model.metadata?.aliasOf, 'deepseek-flash');
      assert.equal(model.metadata?.apiStatus, 'redirected');
      assert.equal(model.vision, true);
      assert.deepEqual(model.cost, getModel('deepseek-flash').cost);
    }

    assert.equal(getModel('glm-5.3-flashx-legal').metadata?.apiStatus, 'restricted');
    assert.deepEqual(getModel('glm-5.3-flashx-legal').metadata?.availability, ['enterprise-application']);
    const mini = getModel('MiniMax-M3.1-Flash');
    assert.equal(mini.limit?.output, 524288);
    assert.equal(mini.temperature, false);
    assert.equal(mini.extra_capabilities?.reasoning?.effort, 'max');
    assert.deepEqual(mini.reasoning_options, [{ type: 'effort', values: ['low', 'medium', 'high', 'xhigh', 'max'] }]);
    assert.equal(mini.cost?.input, 0.15);
    assert.equal(getModel('MiniMax-M3').temperature, false);
    assert.equal(getModel('MiniMax-M2.7').metadata?.officialSunsetDate, '2026-11-18');
  });
});

test('preserves November model pricing, controls, and access restrictions in generated output', async () => {
  await withoutApiKeys(async () => {
    const result = await synthesizeCustomProvider();
    const providerInfo = createProviderInfo('custom-provider', 'custom provider', result.models);
    JsonValidator.validateProviderInfo(providerInfo);
    const provider = createModelsDevProvider(providerInfo);
    applyReasoningPortraits({ providers: { [provider.id]: provider } });
    const getModel = (id: string) => {
      const model = provider.models.find(item => item.id === id);
      assert.ok(model, `Missing selected model: ${id}`);
      return model;
    };

    const cyber = getModel('gpt-6-cyber');
    assert.equal(cyber.limit?.context, 1050000);
    assert.equal(cyber.limit?.input, 922000);
    assert.equal(cyber.limit?.output, 128000);
    assert.equal(cyber.vision, true);
    assert.equal(cyber.tool_call, true);
    assert.equal(cyber.structured_output, true);
    assert.deepEqual(cyber.modalities, { input: ['text', 'image'], output: ['text'] });
    assert.deepEqual(cyber.cost, { input: 20, output: 100, cache_read: 2, cache_write: 25 });
    assert.deepEqual(cyber.reasoning, { supported: true });
    assert.equal(cyber.extra_capabilities?.reasoning?.supported, true);
    assert.equal(cyber.extra_capabilities?.reasoning?.default_enabled, undefined);
    assert.equal(cyber.extra_capabilities?.reasoning?.effort, undefined);
    assert.equal(cyber.extra_capabilities?.reasoning?.effort_options, undefined);
    assert.equal(cyber.reasoning_options, undefined);
    assert.equal(cyber.temperature, undefined);
    assert.equal(cyber.attachment, undefined);
    assert.equal(cyber.knowledge, undefined);
    assert.equal(cyber.release_date, '2026-11-05');
    assert.equal(cyber.metadata?.apiStatus, 'restricted');
    assert.deepEqual(cyber.metadata?.availability, ['daybreak-red-approval']);
    assert.equal(cyber.metadata?.pricingBasis, 'standard-up-to-272k-input');
    assert.equal(cyber.metadata?.apiListed, false);

    for (const id of ['claude-fable-5-2', 'claude-mythos-5-2']) {
      const model = getModel(id);
      assert.equal(model.limit?.context, 1000000);
      assert.equal(model.limit?.output, 128000);
      assert.equal(model.vision, true);
      assert.equal(model.attachment, true);
      assert.equal(model.tool_call, true);
      assert.equal(model.structured_output, true);
      assert.equal(model.temperature, false);
      assert.equal(model.knowledge, '2026-06');
      assert.equal(model.release_date, '2026-11-09');
      assert.deepEqual(model.modalities, { input: ['text', 'image', 'pdf'], output: ['text'] });
      assert.deepEqual(model.cost, { input: 8, output: 40, cache_read: 0.2, cache_write: 10 });
      assert.deepEqual(model.reasoning, { supported: true, default: true });
      assert.deepEqual(model.reasoning_options, [
        { type: 'effort', values: ['low', 'medium', 'high', 'xhigh', 'max'] },
      ]);
      const portrait = model.extra_capabilities?.reasoning;
      assert.equal(portrait?.mode, 'effort');
      assert.equal(portrait?.effort, 'high');
      assert.equal(portrait?.default_enabled, true);
      assert.equal(portrait?.budget, undefined);
      assert.deepEqual(portrait?.effort_options, ['low', 'medium', 'high', 'xhigh', 'max']);
      assert.deepEqual(portrait?.continuation, ['thinking_blocks']);
      assert.equal(model.metadata?.apiListed, false);
    }
    assert.equal(getModel('claude-fable-5-2').metadata?.apiStatus, 'active');
    assert.equal(getModel('claude-mythos-5-2').metadata?.apiStatus, 'restricted');
    assert.deepEqual(getModel('claude-mythos-5-2').metadata?.availability, ['organization-verification']);
  });
});

test('preserves GLM-5.4 public API capabilities and pricing in generated output', async () => {
  await withoutApiKeys(async () => {
    const result = await synthesizeCustomProvider();
    const providerInfo = createProviderInfo('custom-provider', 'custom provider', result.models);
    JsonValidator.validateProviderInfo(providerInfo);
    const provider = createModelsDevProvider(providerInfo);
    applyReasoningPortraits({ providers: { [provider.id]: provider } });

    const model = provider.models.find(item => item.id === 'glm-5.4');
    assert.ok(model);
    assert.equal(model.limit?.context, 1000000);
    assert.equal(model.limit?.output, 131072);
    assert.equal(model.vision, true);
    assert.equal(model.attachment, true);
    assert.equal(model.tool_call, true);
    assert.equal(model.structured_output, true);
    assert.equal(model.temperature, true);
    assert.deepEqual(model.modalities, { input: ['text', 'image', 'video', 'pdf'], output: ['text'] });
    assert.deepEqual(model.reasoning, { supported: true, default: true });
    assert.deepEqual(model.reasoning_options, [{ type: 'effort', values: ['low', 'high', 'max'] }]);
    assert.equal(model.extra_capabilities?.reasoning?.effort, 'max');
    assert.equal(model.extra_capabilities?.reasoning?.default_enabled, true);
    assert.deepEqual(model.extra_capabilities?.reasoning?.continuation, ['thinking_blocks']);
    assert.deepEqual(model.cost, { input: 1.4, output: 4.4, cache_read: 0.26, cache_write: 0 });
    assert.equal(model.release_date, '2026-11-23');
    assert.equal(model.last_updated, '2026-12-02');
    assert.equal(model.metadata?.apiStatus, 'active');
    assert.deepEqual(model.metadata?.availability, ['api', 'glm-coding-plan']);
  });
});

test('preserves GPT-6.2 limits, reasoning controls, and pricing in generated output', async () => {
  await withoutApiKeys(async () => {
    const result = await synthesizeCustomProvider();
    const providerInfo = createProviderInfo('custom-provider', 'custom provider', result.models);
    JsonValidator.validateProviderInfo(providerInfo);
    const provider = createModelsDevProvider(providerInfo);
    applyReasoningPortraits({ providers: { [provider.id]: provider } });

    const expectedModels = [
      {
        id: 'gpt-6.2-astra',
        knowledge: '2026-05-18',
        cost: { input: 8, output: 40, cache_read: 0.4, cache_write: 10 },
        cacheWrite12h: 20,
      },
      {
        id: 'gpt-6.2-sol',
        knowledge: '2026-06-01',
        cost: { input: 2, output: 10, cache_read: 0.1, cache_write: 2.5 },
        cacheWrite12h: 5,
      },
    ];
    for (const expected of expectedModels) {
      const model = provider.models.find(item => item.id === expected.id);
      assert.ok(model, `Missing selected model: ${expected.id}`);
      assert.equal(model.limit?.context, 1050000);
      assert.equal(model.limit?.input, 922000);
      assert.equal(model.limit?.output, 128000);
      assert.equal(model.vision, true);
      assert.equal(model.attachment, true);
      assert.equal(model.tool_call, true);
      assert.equal(model.structured_output, true);
      assert.equal(model.temperature, false);
      assert.deepEqual(model.modalities, { input: ['text', 'image', 'pdf'], output: ['text'] });
      assert.deepEqual(model.cost, expected.cost);
      assert.equal(model.knowledge, expected.knowledge);
      assert.equal(model.release_date, '2026-11-17');
      assert.equal(model.last_updated, '2026-11-17');
      assert.equal(model.open_weights, false);
      assert.deepEqual(model.reasoning, { supported: true, default: true });
      assert.deepEqual(model.reasoning_options, [
        { type: 'effort', values: ['low', 'medium', 'high', 'xhigh', 'max'] },
      ]);
      const portrait = model.extra_capabilities?.reasoning;
      assert.equal(portrait?.mode, 'effort');
      assert.equal(portrait?.default_enabled, true);
      assert.deepEqual(portrait?.effort_options, ['low', 'medium', 'high', 'xhigh', 'max']);
      assert.equal(portrait?.effort, undefined);
      assert.equal(portrait?.budget, undefined);
      assert.equal(portrait?.verbosity, undefined);
      assert.equal(model.metadata?.sourceProvider, 'openai');
      assert.equal(model.metadata?.lifecycle, 'active');
      assert.equal(model.metadata?.apiStatus, 'active');
      assert.equal(model.metadata?.apiListed, false);
      assert.equal(model.metadata?.pricingBasis, 'standard-up-to-272k-input');
      const sourceDocs = model.metadata?.sourceDocs as string[];
      assert.ok(sourceDocs.includes(`https://developers.openai.com/api/docs/models/${expected.id}`));
      const notes = model.metadata?.notes as string[];
      assert.ok(notes.includes('Tool calling requires the Responses API.'));
      assert.ok(notes.some(note => note.includes('not a documented API default')));
      assert.ok(notes.includes('Prompts with more than 272K input tokens are priced at 2x input and cache rates and 1.5x output for the full request.'));
      assert.ok(notes.some(note =>
        note.includes('30-minute retention; 12-hour retention costs')
        && note.endsWith(expected.cacheWrite12h + ' per million tokens before long-context adjustments.'),
      ));
      assert.ok(notes.some(note => note.includes('prefix edits')));
    }
  });
});

test('preserves Gemini 4 Carbon, Neon, and Hydrogen capabilities in generated output', async () => {
  await withoutApiKeys(async () => {
    const result = await synthesizeCustomProvider();
    const providerInfo = createProviderInfo('custom-provider', 'custom provider', result.models);
    JsonValidator.validateProviderInfo(providerInfo);
    const provider = createModelsDevProvider(providerInfo);
    applyReasoningPortraits({ providers: { [provider.id]: provider } });
    const getModel = (id: string) => {
      const model = provider.models.find(item => item.id === id);
      assert.ok(model, `Missing selected model: ${id}`);
      return model;
    };

    const carbon = getModel('gemini-4-carbon');
    assert.equal(carbon.limit?.context, 1048576);
    assert.equal(carbon.limit?.output, 65536);
    assert.equal(carbon.vision, true);
    assert.equal(carbon.attachment, true);
    assert.equal(carbon.tool_call, true);
    assert.equal(carbon.structured_output, true);
    assert.equal(carbon.temperature, false);
    assert.deepEqual(carbon.modalities, { input: ['text', 'image', 'video', 'audio', 'pdf'], output: ['text'] });
    assert.deepEqual(carbon.cost, { input: 4, output: 20, cache_read: 0.2 });
    assert.equal(carbon.knowledge, '2026-03');
    assert.equal(carbon.release_date, '2026-11-10');
    assert.equal(carbon.last_updated, '2026-12-01');
    assert.equal(carbon.open_weights, false);
    assert.deepEqual(carbon.reasoning_options, [{ type: 'effort', values: ['low', 'medium', 'high'] }]);
    assert.equal(carbon.extra_capabilities?.reasoning?.mode, 'level');
    assert.equal(carbon.extra_capabilities?.reasoning?.level, 'medium');
    assert.deepEqual(carbon.extra_capabilities?.reasoning?.level_options, ['low', 'medium', 'high']);
    assert.deepEqual(carbon.extra_capabilities?.reasoning?.continuation, ['thought_signatures']);
    assert.equal(carbon.metadata?.pricingBasis, 'standard');
    assert.deepEqual(carbon.metadata?.availability, ['api', 'paid-tier']);

    const neon = getModel('gemini-4-neon');
    assert.equal(neon.limit?.context, 1048576);
    assert.equal(neon.limit?.output, 65536);
    assert.deepEqual(neon.cost, { input: 3, output: 15, cache_read: 0.15 });
    assert.equal(neon.knowledge, '2026-03');
    assert.equal(neon.release_date, '2026-11-18');
    assert.equal(neon.temperature, false);
    assert.deepEqual(neon.modalities, { input: ['text', 'image', 'video', 'audio', 'pdf'], output: ['text'] });
    assert.deepEqual(neon.reasoning_options, [{ type: 'effort', values: ['low', 'medium', 'high', 'xhigh'] }]);
    assert.equal(neon.extra_capabilities?.reasoning?.level, 'high');
    assert.deepEqual(neon.extra_capabilities?.reasoning?.level_options, ['low', 'medium', 'high', 'xhigh']);
    assert.deepEqual(neon.metadata?.availability, ['api', 'paid-tier']);

    const hydrogen = getModel('gemini-4-hydrogen');
    assert.equal(hydrogen.limit?.context, 1048576);
    assert.equal(hydrogen.limit?.output, 65536);
    assert.deepEqual(hydrogen.cost, { input: 0.75, output: 3.75, cache_read: 0.0375 });
    assert.equal(hydrogen.knowledge, '2026-03');
    assert.equal(hydrogen.release_date, '2026-11-12');
    assert.equal(hydrogen.temperature, false);
    assert.deepEqual(hydrogen.modalities, { input: ['text', 'image', 'video', 'audio', 'pdf'], output: ['text'] });
    assert.deepEqual(hydrogen.reasoning_options, [{ type: 'effort', values: ['low', 'medium', 'high', 'xhigh'] }]);
    assert.equal(hydrogen.extra_capabilities?.reasoning?.level, 'high');
    assert.deepEqual(hydrogen.extra_capabilities?.reasoning?.level_options, ['low', 'medium', 'high', 'xhigh']);
    assert.deepEqual(hydrogen.metadata?.availability, ['api', 'free-tier', 'paid-tier']);
  });
});

test('preserves Step 5 GA capabilities and pricing in generated output', async () => {
  await withoutApiKeys(async () => {
    const result = await synthesizeCustomProvider();
    const providerInfo = createProviderInfo('custom-provider', 'custom provider', result.models);
    JsonValidator.validateProviderInfo(providerInfo);
    const provider = createModelsDevProvider(providerInfo);
    applyReasoningPortraits({ providers: { [provider.id]: provider } });

    const model = provider.models.find(item => item.id === 'step-5');
    assert.ok(model);
    assert.equal(model.limit?.context, 1000000);
    assert.equal(model.limit?.output, 64000);
    assert.equal(model.vision, true);
    assert.equal(model.attachment, true);
    assert.equal(model.tool_call, true);
    assert.equal(model.structured_output, true);
    assert.deepEqual(model.modalities, { input: ['text', 'image', 'video'], output: ['text'] });
    assert.deepEqual(model.cost, { input: 1, output: 2.7, cache_read: 0.1 });
    assert.equal(model.release_date, '2026-12-01');
    assert.equal(model.last_updated, '2026-12-01');
    assert.equal(model.open_weights, undefined);
    assert.equal(model.knowledge, undefined);
    assert.deepEqual(model.reasoning, { supported: true, default: true });
    assert.deepEqual(model.reasoning_options, [
      { type: 'effort', values: ['low', 'medium', 'high', 'xhigh', 'max'] },
    ]);
    const portrait = model.extra_capabilities?.reasoning;
    assert.equal(portrait?.mode, 'effort');
    assert.equal(portrait?.default_enabled, true);
    assert.equal(portrait?.effort, undefined);
    assert.deepEqual(portrait?.effort_options, ['low', 'medium', 'high', 'xhigh', 'max']);
    assert.equal(model.metadata?.lifecycle, 'active');
    assert.equal(model.metadata?.apiStatus, undefined);

    const preview = provider.models.find(item => item.id === 'step-5-preview');
    assert.ok(preview);
    assert.equal(preview.metadata?.lifecycle, 'preview');
    assert.deepEqual(preview.extra_capabilities?.reasoning?.effort_options, ['low', 'medium', 'high']);
  });
});

test('keeps deterministic ordering for identical seed data', async () => {
  await withoutApiKeys(async () => {
    const first = await synthesizeCustomProvider();
    const second = await synthesizeCustomProvider();

    assert.deepEqual(
      first.models.map(model => model.id),
      second.models.map(model => model.id),
    );
  });
});

test('keeps successful sources when one adapter fails', async () => {
  const catalog: CustomProviderSeedCatalog = {
    updatedAt: '2026-04-23T00:00:00.000Z',
    maxModels: 30,
    provider: {
      id: 'custom-provider',
      name: 'custom provider',
    },
    sources: [],
  };

  const successfulModel = createModelInfo(
    'example-model',
    'Example Model',
    8192,
    4096,
    false,
    true,
    false,
    ModelType.Chat,
  );

  const failingAdapter: ModelsAdapter = {
    sourceId: () => 'openai',
    displayName: () => 'OpenAI',
    fetchModels: async () => {
      throw new Error('boom');
    },
  };

  const successfulAdapter: ModelsAdapter = {
    sourceId: () => 'gemini',
    displayName: () => 'Gemini',
    fetchModels: async (): Promise<SourceDiscoveryResult> => ({
      source: {
        id: 'gemini',
        displayName: 'Gemini',
        models: [],
      },
      models: [successfulModel],
      summary: {
        sourceId: 'gemini',
        displayName: 'Gemini',
        selected: 1,
        apiModels: 0,
        seedModels: 1,
        status: 'seed',
      },
    }),
  };

  const result = await synthesizeCustomProvider({
    catalog,
    adapters: [failingAdapter, successfulAdapter],
  });

  assert.deepEqual(result.models.map(model => model.id), ['example-model']);
  assert.equal(result.summaries[0].status, 'api-error');
  assert.equal(result.summaries[1].selected, 1);
});
