# custom provider

`custom provider` is a generated first-tier fallback catalog for custom provider model capability metadata.
It combines compact, high-signal model cards from official sources into a normal PublicProviderConf provider output:

- `dist/custom-provider.json`
- `dist/all.json` provider entry: `custom-provider`

The catalog contains 67 selected chat, coding, reasoning, and frontier models across nine sources. It is designed to be used before AIHubMix, while AIHubMix remains available as the broader lower-tier fallback source. Inclusion provides capability metadata; it does not guarantee that an official or third-party endpoint serves the model.

## Selected Models

The maintained selection is dated December 2, 2026. Model IDs are exact API identifiers; product names and release dates are not synthesized into additional aliases.

| Official source | Count | Model IDs |
| --- | ---: | --- |
| [OpenAI](https://developers.openai.com/api/docs/models) | 13 | `gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6-cyber`, `gpt-6.1-terra`, `gpt-6.1-sol`, `gpt-6-astra`, `gpt-6-sol`, `gpt-6-luna`, `gpt-5.6`, `gpt-5.6-sol`, `gpt-5.6-terra`, `gpt-5.6-luna`, `gpt-5.5` |
| [Anthropic](https://platform.claude.com/docs/en/about-claude/models/overview) · [Opus 5.5 announcement](https://www.anthropic.com/claude-opus-5-5) | 10 | `claude-fable-5-2`, `claude-mythos-5-2`, `claude-sonnet-5-5`, `claude-haiku-5-5`, `claude-fable-5-1`, `claude-opus-5-5`, `claude-opus-5`, `claude-sonnet-5`, `claude-fable-5`, `claude-haiku-4-5` |
| [Google Gemini](https://ai.google.dev/gemini-api/docs/models) | 10 | `gemini-4-carbon`, `gemini-4-neon`, `gemini-4-hydrogen`, `gemini-4-argon`, `gemini-3.8-flash`, `gemini-3.1-pro-preview`, `gemini-3.7-flash`, `gemini-3.6-flash`, `gemini-3.5-flash`, `gemini-3.5-flash-lite` |
| [Kimi / Moonshot](https://platform.kimi.ai/docs/models) | 7 | `kimi-k3.1-pro`, `kimi-k3.1-pro-highspeed`, `kimi-k3`, `kimi-k2.7-code`, `kimi-k2.7-code-highspeed`, `kimi-k2.6`, `kimi-k2.5` |
| [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) | 4 | `deepseek-flash`, `deepseek-v4-flash`, `deepseek-v4-pro`, `deepseek-v4-flash-vision-exp` |
| [Zhipu GLM](https://docs.z.ai/guides/overview/pricing) | 6 | `glm-5.4`, `glm-5.3-flashx-legal`, `glm-5.3`, `glm-5.3-flash`, `glm-5.3-flashx`, `glm-5.2` |
| [MiniMax](https://platform.minimax.io/docs/guides/models-intro) | 4 | `MiniMax-M3.1-Flash`, `MiniMax-M3`, `MiniMax-M2.7`, `MiniMax-M2.7-highspeed` |
| [StepFun](https://platform.stepfun.ai/docs/en/guides/models/step-5) | 5 | `step-5`, `step-5-preview`, `step-3.7-flash`, `step-3.5-flash-2603`, `step-3.5-flash` |
| [Qwen](https://www.alibabacloud.com/help/en/model-studio/models) | 8 | `qwen3.8-max`, `qwen3.8-omni-flash`, `qwen3.7-plus`, `qwen3.8-flash`, `qwen3.7-flash`, `qwen3-coder-plus`, `qwen3-coder-flash`, `qwen3-coder-next` |

Selection favors current models while keeping explicit compatibility coverage: GPT-5.5, GPT-5.6, Gemini Flash back through 3.5, Gemini 3.1 Pro Preview, Claude Opus 5, Claude Fable 5, and Kimi K2.5. Kimi K2.6 and GLM-5.2 also retain support for disabling thinking. GLM-5.4 has a public Z.AI model guide and pay-as-you-go pricing ($1.40 input / $4.40 output, $0.26 cached input) and remains available on the GLM Coding Plan. Models outside this table are excluded from this fallback catalog, regardless of whether their upstream API remains available.

Kimi K2.5 is a compatibility entry with `metadata.lifecycle = "legacy"`, `metadata.apiStatus = "retired"`, and `metadata.officialSunsetDate = "2026-08-31"`. Kimi retired the model on that date, and calls to the retired names now return a 404 error; the metadata and historical pricing remain available for third-party providers. Claude Fable 5 is retained with `metadata.lifecycle = "legacy"` and `metadata.apiStatus = "active-legacy"` because Anthropic lists it as Active (legacy). The three Qwen3 Coder entries carry `lifecycle = "legacy"` because Alibaba no longer recommends them. Preview and experimental entries retain their lifecycle annotations.

## Capability And Pricing Notes

- GPT-6.2 Astra is the OpenAI flagship, with GPT-6.2 Sol as the balanced option. Both expose `low`, `medium`, `high`, `xhigh`, and `max` reasoning effort, reject `none`, and require the Responses API for tool calling. Their API effort default is unspecified; `medium` is a migration recommendation, not an asserted default. Earlier GPT-6 Sol and Luna retain `none` through `max` effort and default to `medium`; their Chat Completions function calling requires `reasoning_effort = none`. GPT-6.1 Sol retains its documented `medium` default and `low` through `max` controls. GPT-6 Astra and GPT-6.1 Sol tool calling require Responses. The retained GPT-6 models share a 1.05M context and 128K output limits. The `gpt-5.6` alias routes to `gpt-5.6-sol`, and both carry promotional prices.
- Claude Opus 5.5 was released on September 22, 2026, with a 1M context window, 128K output limit, and adaptive thinking that cannot be disabled. Effort accepts `low` through `max` and defaults to `high`. API accounts created on or after August 31, 2026 must preserve prior thinking blocks. Standard rates are $4 input / $20 output, with $0.20 cache reads and $5 cache writes per million tokens. Claude Fable 5.1 always uses adaptive thinking, defaults to `high` effort, does not support forced tool use, and bills cache reads at a quarter of the Fable 5 rate. Claude Opus 5 can disable thinking only at effort `high` or lower.
- Gemini 4 Carbon is the strongest-reasoning Gemini 4 model (released November 10, 2026); Gemini 4 Neon (November 18) sits between Hydrogen and Carbon with a focus on coding and agentic work; Gemini 4 Hydrogen (November 12) is the fast, cost-efficient option and the only Gemini 4 model with a free tier. All three share a 1,048,576-token context across input, thinking, and output, a 65,536-token synchronous output ceiling, text/image/video/audio/PDF input, and implicit-only caching; sampling parameters are ignored. Carbon accepts `low`, `medium` (default), and `high` thinking levels; Neon and Hydrogen add `xhigh` and default to `high`; `minimal` is unsupported across the family. Carbon and Neon are paid-tier only. Standard paid-tier rates per million tokens: Carbon $4 input / $20 output ($0.20 cached), Neon $3 / $15 ($0.15 cached), Hydrogen $0.75 / $3.75 ($0.0375 cached).
- Gemini 3.7 Flash and Gemini 3.8 Flash accept `low`, `medium`, and `high` thinking levels, with `medium` as the default. `minimal` is unsupported. Earlier retained Flash models keep their own controls.
- DeepSeek V4.1 Flash (`deepseek-flash`) is the current API model: 1M context, 384K output, and native vision. Thinking is on by default at `high` effort, with `low`, `high`, and `max` as the effective levels. Its current upstream version is `DeepSeek-V4.1-Flash-1017`. The retired names `deepseek-v4-flash` and `deepseek-v4-flash-vision-exp` remain accepted aliases and use its vision capabilities and Flash pricing; their metadata records `apiStatus = "redirected"` and `aliasOf = "deepseek-flash"`.
- DeepSeek V4 Flash and Pro both expose the effective reasoning levels `low`, `high`, and `max`, defaulting to `high`. The API maps `medium` and `xhigh` to `high`. Temperature affects only non-thinking requests.
- Kimi K3 always thinks and defaults to `max` effort. Its output ceiling is 1,048,576 tokens; 131,072 is the default, and input plus requested output must fit the shared context window. Both K2.7 Code variants also always think. Kimi sampling temperatures are fixed by model and thinking mode.
- GLM-5.4 is the Zhipu flagship: 1M context, 131,072 output, text/image/video/PDF input, tool calling, structured output, and `low`, `high`, and `max` effort, with `max` recorded as the default. The public [Z.AI model guide](https://docs.z.ai/guides/llm/glm-5.4) and [pricing page](https://docs.z.ai/guides/overview/pricing) list pay-as-you-go rates of $1.40 input / $4.40 output with $0.26 cached input per million tokens; cached input storage is limited-time free. The model remains available to GLM Coding Plan users, recorded in `metadata.availability`. GLM-5.3 and GLM-5.3-Flash always think and expose `low`, `high`, and `max` effort. Flash accepts image, video, text, and file input, and its promotional rate ended on September 10, 2026. GLM-5.3-FlashX serves GLM-5.3-Flash at about 200 tokens per second ($0.37 input / $1.25 output) and is not yet available on the GLM Coding Plan. GLM-5.2 retains optional thinking and accepts the wider `none` through `max` range: `none` and `minimal` stop thinking, `low` and `medium` map to `high`, and `xhigh` maps to `max`.
- Step 5 is StepFun's GA frontier model, released December 1, 2026: 1M context, text/image/video input, tool calling, structured output (JSON Mode and JSON Schema), and prompt caching, with `low`, `medium`, `high`, `xhigh`, and `max` reasoning effort set via `reasoning_effort` (Chat Completions), `output_config.effort` (Messages), or `reasoning.effort` (Responses). Official docs recommend `medium` without declaring it the API default, so no default effort is recorded. The model card caps output at 64K tokens, recorded as 64,000 here. Rates are $1.00 input / $2.70 output with $0.10 cache-hit input per million tokens; cache-miss input includes writing new cache content, and output billing includes the reasoning process. Step 5 Preview remains listed with `low`, `medium`, and `high` effort and no announced retirement date; its model card caps output at 64k tokens, and the generic API description of `max_tokens = INF` does not override that model-specific limit. Step 3.7 Flash supports image/video input and `low`, `medium`, and `high` reasoning effort. Step 3.5 Flash 2603 supports `low` and `high`; the base 3.5 entry does not advertise effort controls. StepFun returns reasoning in the `reasoning` field by default; `reasoning_format=deepseek-style` selects `reasoning_content`. Output shares the context window, and structured output support refers to JSON mode.
- Qwen3.8 Omni Flash, released September 17, supports text, image, audio, and video input, text output, function calling, web search, a 1M context window, and 131,072 output tokens. Thinking defaults to `xhigh`; `minimal` maps to `low`, `high` and `max` map to `xhigh`, and `none` disables thinking. Its Singapore International text rates are $0.15 input / $0.47 output per million tokens, with $0.016 cache-hit input. Qwen3.8 Max/Flash and Qwen3.7 Plus support thinking toggles and token budgets, and the Qwen3.8 series also accepts `reasoning.effort` (`none`, `low`, `medium`, `xhigh`, default `xhigh`); effort and `thinking_budget` cannot be combined. Their thinking input limit is 983,616 tokens, and their maximum reasoning budget is 262,144 tokens. Qwen3.7 Flash and Qwen3.7 Plus keep only the toggle and budget controls because the official effort list does not name the Qwen3.7 series. The Qwen3 Coder entries are legacy, do not expose thinking controls, and are documented without function calling on the International endpoints. Tool support follows Qwen's function-calling guide; hosted model cards list regional restrictions, so endpoint-specific capabilities take precedence over this fallback metadata.

Costs are documentation snapshots in USD per million tokens. DeepSeek uses peak prices; off-peak rates are half those values. Qwen uses Singapore International pricing and explicit cache rates, with the input tier recorded in `metadata.pricingBasis`. Gemini 3.6 Flash, 3.7 Flash, and 3.8 Flash carry introductory Global prices annotated with `metadata.pricingValidUntil`. GPT-6.2 Astra, GPT-6.2 Sol, GPT-6 Cyber, GPT-6 Sol, GPT-6.1 Sol, and GPT-6 Luna rates are standard rates for prompts up to 272K input tokens; longer prompts have separate input, cache, and output rates. GPT-5.6 Sol plus the `gpt-5.6` alias carry promotional prices annotated with `metadata.pricingValidUntil`. GLM-5.3-Flash returned to its standard rate when its promotional period ended on September 10, 2026. MiniMax M3 prices are permanent 50%-off standard-tier rates, with multi-tier and priority pricing recorded in `metadata.notes`. The generator does not calculate regional tiers, discounts, or future prices.

## December Model Details

- [Gemini 4 Carbon](https://ai.google.dev/gemini-api/docs/models/gemini-4-carbon), [Gemini 4 Neon](https://ai.google.dev/gemini-api/docs/models/gemini-4-neon), and [Gemini 4 Hydrogen](https://ai.google.dev/gemini-api/docs/models/gemini-4-hydrogen) were released on November 10, November 18, and November 12, 2026 respectively (per the [DeepMind model cards](https://deepmind.google/models/model-cards/gemini-4-carbon/) and the [Gemini API changelog](https://ai.google.dev/gemini-api/docs/changelog)). All three share a 1,048,576-token context across input, thinking, and output, a 65,536-token synchronous output ceiling with [background long decode](https://ai.google.dev/gemini-api/docs/long-decode) for the remaining context, text/image/video/audio/PDF input, text output, function calling, structured output, and a March 2026 knowledge cutoff. Sampling parameters are ignored and only implicit caching is supported. Carbon is the strongest-reasoning variant with `low`, `medium` (default), and `high` thinking levels; Neon and Hydrogen add `xhigh` and default to `high`; `minimal` is unsupported across the family. Carbon and Neon are paid-tier only; Hydrogen also has a free tier. Standard paid-tier rates per million tokens: Carbon $4 input / $20 output ($0.20 cached input), Neon $3 / $15 ($0.15 cached), Hydrogen $0.75 / $3.75 ($0.0375 cached). Introductory pricing for Carbon and Argon ended on November 30, 2026; [Gemini 4 Argon](https://ai.google.dev/gemini-api/docs/models/gemini-4-argon) now uses the same standard $4 input / $20 output rates from December 1, 2026.
- [Step 5](https://platform.stepfun.ai/docs/en/guides/models/step-5) was released on December 1, 2026 as StepFun's GA agentic flagship: 1M context, 64K output (recorded as 64,000), text/image/video input, tool calling, structured output via JSON Mode and JSON Schema, and prompt caching. Chat Completions, Messages, and Responses APIs are supported. Reasoning effort accepts `low`, `medium`, `high`, `xhigh`, and `max`; official docs recommend `medium` without declaring it the API default, so no default effort is recorded. Rates are $1.00 input / $2.70 output with $0.10 cache-hit input per million tokens; cache-miss input billing includes writing new cache content, and output billing includes the reasoning process. Step 5 Preview remains listed with no announced retirement date.

## November Model Details

- [GPT-6.2 Astra](https://developers.openai.com/api/docs/models/gpt-6.2-astra) and [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) were [released on November 17, 2026](https://developers.openai.com/codex/whats-new/gpt-62-astra-sol). Both have a 1,050,000-token context window, a 922,000-token input limit, 128,000 output tokens, text/image input, text output, function calling, and structured outputs. PDF attachment support follows the [vision-model file-input rules](https://developers.openai.com/api/docs/guides/pdf-files). Knowledge cutoffs are May 18, 2026 for Astra and June 1, 2026 for Sol. Reasoning stays enabled with `low`, `medium`, `high`, `xhigh`, and `max` effort; no default effort or verbosity is inferred. The [migration guide](https://developers.openai.com/api/docs/guides/latest-model) recommends `medium`, requires Responses for tool calling, and says to omit unsupported sampling and log-probability parameters. Prefix edits, model downgrades, or end-user or organization changes cause prior reasoning items to be dropped; keep the prefix unchanged to preserve reasoning and cache eligibility.

  Standard prices in USD per million tokens for prompts up to 272K input tokens:

  | Model | Input | Output | Cache read | Cache write (30m) | Cache write (12h) |
  | --- | ---: | ---: | ---: | ---: | ---: |
  | GPT-6.2 Astra | $8 | $40 | $0.40 | $10 | $20 |
  | GPT-6.2 Sol | $2 | $10 | $0.10 | $2.50 | $5 |

  Above 272K input tokens, input and cache rates double and output rates increase by 1.5x for the entire request. The generated `cost.cache_write` uses 30-minute retention; 12-hour retention and long-context pricing remain documented in metadata notes rather than replacing the standard baseline. Service-tier prices are separate; see [OpenAI pricing](https://developers.openai.com/api/docs/pricing).

- [GPT-6 Cyber](https://developers.openai.com/api/docs/models/gpt-6-cyber) was released on November 5, 2026 and accepts text and image input with text output. It has a 1,050,000-token context window, a 922,000-token input limit, 128,000 output tokens, function calling, and structured outputs. Standard short-context rates are $20 input / $100 output, $2 cached input, and $25 for 30-minute cache writes per million tokens; prompts above 272K input tokens cost $40 input / $4 cached input / $150 output. Twelve-hour cache writes cost $50 for prompts up to 272K input tokens; cache-write pricing is not offered for the longer-input tier. Access requires Daybreak Red and GPT-6-Cyber approval plus project setup. Reasoning is supported, but the exact effort controls, default, knowledge cutoff, and sampling constraints are left unspecified rather than inferred.
- [Claude Fable 5.2](https://platform.claude.com/docs/en/models/fable-5-2/whats-new-fable-5-2) and [Claude Mythos 5.2](https://platform.claude.com/docs/en/models/mythos-5-2/overview) were released on November 9, 2026 with 1M context, 128K output, text/image/PDF input, and text output. Adaptive thinking is always on across `low` through `max` effort and defaults to `high`; there is no toggle or token budget, so sampling parameters are omitted. Forced tool use with `any` or `tool` returns 400. Requests require 30-day data retention unless Anthropic expressly authorizes zero data retention, and editing the account prefix invalidates prior thinking blocks on every account. `computer_20251124` returns 400 except on Amazon Bedrock; use `computer_toolset_20260801`. Organizations using CMEK cannot use strict tool use or structured outputs. Rates are $8 input / $40 output, $0.20 cache reads, $10 five-minute cache writes, and $16 one-hour cache writes per million tokens. Fable is available to all API customers; Mythos requires organization verification. These entries describe official API capabilities and do not assert third-party endpoint availability.

## October Model Details

- [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) adds a 1.05M context window, a 922K input limit, and 128K output. Reasoning effort accepts `none`, `low`, `medium`, `high`, `xhigh`, and `max`, defaulting to `medium`. Tool calling requires Responses. Standard short-context rates are $1 input / $5 output, $0.05 cached input, and $1.25 for 30-minute cache writes. [OpenAI pricing](https://developers.openai.com/api/docs/pricing) lists longer retention and long-context rates separately.
- [Claude Sonnet 5.5](https://platform.claude.com/docs/en/models/sonnet-5-5/overview) and [Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/overview) both support 1M context and 128K output. Both expose `low` through `max` effort; defaults are `high` and `medium`, respectively. Sonnet rejects disabled thinking and forced tool use; `between_tools` is available only at `high` effort or below. Haiku can disable thinking at `high` or below. Haiku rates apply to prompts up to 100K tokens, with higher rates recorded in its metadata notes. [Thinking controls](https://platform.claude.com/docs/en/build-with-claude/thinking) describe these restrictions.
- [Gemini 4 Argon](https://ai.google.dev/gemini-api/docs/models/gemini-4-argon) shares 1,048,576 tokens across input, thinking, and output. This catalog records the synchronous 65,536-token output ceiling. [Background long decode](https://ai.google.dev/gemini-api/docs/long-decode) can use the remaining context. Thinking levels are `low`, `medium` (default), and `high`; sampling parameters are ignored and only implicit caching is supported. Introductory pricing ended on November 30, 2026; standard paid-tier rates of $4 input / $20 output with $0.20 cached input apply from December 1, 2026.
- [Kimi K3.1 Pro and Highspeed](https://platform.kimi.ai/docs/guide/kimi-k3-1-pro-quickstart) support 1,048,576-token context and output, with a default output limit of 131,072. Thinking is always enabled at `low`, `high`, or `max` effort, defaulting to `max`; sampling parameters are fixed. Access requires at least a $1 top-up. Numeric prices are unspecified in this catalog; consult the [official pricing page](https://platform.kimi.ai/docs/pricing/chat). The guide schedules full weights for November 4, so current open-weight availability is left unspecified. [K2 access](https://platform.kimi.ai/docs/models) closes to new users on October 31, with retirement planned by the end of December; retained K2.7/K2.6 cards carry those notices.
- [GLM-5.3 FlashX Legal](https://docs.z.ai/guides/vlm/glm-5.3-flash#glm-5-3-flashx-legal) uses the documented FlashX limits and controls, with the rates listed in [Z.AI pricing](https://docs.z.ai/guides/overview/pricing). Access is restricted to selected enterprise customers by application and is recorded separately from model capabilities.
- GLM-5.4 was added on November 23 from the Z.AI and Zhipu AI coding-plan model listings, before the public guide existed. The public [model guide](https://docs.z.ai/guides/llm/glm-5.4) and [pricing page](https://docs.z.ai/guides/overview/pricing) now document pay-as-you-go access at $1.40 input / $4.40 output with $0.26 cached input, so `metadata.apiStatus` is `active` and `metadata.availability` covers both the API and the GLM Coding Plan.
- [MiniMax M3.1 Flash](https://www.minimax.io/blog/minimax-m31f) always thinks, supports five effort levels from `low` through `max`, and defaults to `max`. The [hosted API](https://platform.minimax.io/docs/api-reference/text-chat) documents a 524,288-token maximum output for both M3.1 Flash and M3, with 131,072 recommended; sampling parameters are ignored. M3.1 Flash costs $0.15 input / $0.60 output with $0.015 cached input across all context lengths, and its [weights are published](https://huggingface.co/MiniMaxAI/MiniMax-M3.1-Flash). [MiniMax M2.7](https://platform.minimax.io/docs/faq/models) is closed to new users and retires on November 18; plan requests already route to M3.1 Flash.

[Qwen's release list](https://www.alibabacloud.com/help/en/model-studio/newly-released-models) retains the selected text-model IDs. Regional launches and image, audio, or video generation models do not add entries to this text-output fallback selection.

## Environment Variables

The generator uses official list APIs when keys are available:

- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `GEMINI_API_KEY`
- `MOONSHOT_API_KEY`
- `DEEPSEEK_API_KEY`

Zhipu GLM, MiniMax, StepFun, and Qwen use official documentation-derived seeds. StepFun and Qwen reuse the existing seed adapter without network discovery or additional API keys.

Missing API keys only skip that source's live API refresh. The provider still uses the maintained official documentation-derived seed entries for that source.

## Qwen Reasoning Controls

Qwen3.8 Max and Flash use effort as their primary control: `none`, `low`, `medium`,
and `xhigh`. `none` disables thinking; the other three values are the distinct
thinking levels. Omni Flash uses the same portrait options, while its legacy
`reasoning_options` retains the accepted aliases for compatibility.

Max and Flash retain a 0–262144 token budget as an explicit advanced alternative.
The effort option declares `exclusive_with: ["budget"]` in this fallback catalog;
the official `alibaba` and `alibaba-cn` entries reference their existing
`budget_tokens` option instead. Neither form permits sending effort and budget
together. No budget default is emitted for these effort-first models, preventing
older consumers from automatically injecting a conflicting parameter.

The [Alibaba Chat API reference](https://www.alibabacloud.com/help/en/model-studio/qwen-api-via-openai-chat-completions)
(September 28, 2026) still supports `thinking_budget`. It documents an omitted
budget of 131072 and an effort default of `xhigh`, but explicitly selecting `xhigh`
maps to 262144 tokens. Therefore a client's "Use default" choice must omit both
controls rather than materialize either default. This catalog does not translate
effort into budgets; native effort should be sent where the endpoint supports it.

Qwen3.7 Plus and Flash remain budget-controlled. No effort capability is inferred
from a Qwen family name. These changes do not assert that a third-party proxy
accepts the official API's parameters, nor that a model has been retired.

## Refresh Commands

Generate only the custom provider:

```bash
out="$(mktemp -d)"
node build/cli.js fetch-providers -p custom-provider -o "$out"
cp "$out/custom-provider.json" dist/custom-provider.json
rm -rf "$out"
```

A scoped run writes every provider file plus `all.json` into its output directory, so generating directly into `dist` rewrites unrelated providers from the current models.dev snapshot. Write to a temporary directory and copy only `custom-provider.json`.

Generate the full catalog:

```bash
node build/cli.js fetch-all -o dist
```

For development:

```bash
pnpm build
out="$(mktemp -d)"
node build/cli.js fetch-providers -p custom-provider -o "$out"
cp "$out/custom-provider.json" dist/custom-provider.json
rm -rf "$out"
```

## Seeds And Overrides

The seed catalog lives in:

```text
manual-templates/custom-provider-overrides.json
```

This file is excluded from manual template provider loading and is consumed by the custom provider generator directly. It stores official documentation-derived capability metadata, including context windows, output limits, tool/function support, reasoning support, modalities, lifecycle notes, and source URLs.

Official model list APIs are used as an availability/enrichment signal. When those APIs return only basic model IDs, the generator preserves the seed capability metadata and annotates model metadata with API listing status.

Only selected seed IDs are enriched. An unselected model returned by an API cannot enter the catalog, and a missing API listing does not remove a compatibility seed. `metadata.apiListed` records discovery status separately from lifecycle metadata.

When maintaining the selection, verify exact model IDs and capabilities against the source's official documentation, keep `maxModels` aligned with the selected count, and update the table above. Preserve source URLs and any model-specific limits or lifecycle notes. Unknown release dates, prices, and capabilities should be omitted rather than copied from a neighboring model.

## Logging

Generation prints a concise source summary:

```text
Custom provider generation:
  OpenAI: N selected
  Anthropic: N selected
  Gemini: N selected
  Kimi: N selected
  DeepSeek: N selected
  Zhipu: N selected
  MiniMax: N selected
  StepFun: N selected
  Qwen: N selected
```
