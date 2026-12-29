import axios, { AxiosInstance } from 'axios';
import { Provider } from './Provider';
import { createModelInfo, ModelInfo, ModelModalities, ModelType } from '../models/model-info';

export interface MartLLMModel {
  id?: string;
  display_name?: string | null;
  available?: boolean | null;
  context_length?: number | null;
  max_output_tokens?: number | null;
  supports_tools?: boolean | null;
  supports_reasoning?: boolean | null;
  supports_vision?: boolean | null;
  architecture?: {
    input_modalities?: string[] | null;
    output_modalities?: string[] | null;
  } | null;
}

interface MartLLMResponse {
  data?: MartLLMModel[] | null;
}

/**
 * A few entries carry no output limit; they get the same 8192-token default
 * the OpenRouter provider uses when a limit is missing.
 */
export const MARTLLM_DEFAULT_MAX_TOKENS = 8192;

/** Input kinds that are file uploads rather than modalities. */
const ATTACHMENT_INPUTS = new Set(['file', 'pdf']);

function toTokenCount(value?: number | null): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

function toModalities(values?: string[] | null): string[] {
  const seen = new Set<string>();
  for (const value of values ?? []) {
    const normalized = String(value ?? '').trim().toLowerCase();
    if (normalized) {
      seen.add(normalized);
    }
  }
  return [...seen];
}

/**
 * Maps one entry of MartLLM's public model list (`GET /v1/models`, no key
 * needed; without `?type=` it lists chat models only) to a chat model.
 * Entries marked unavailable, entries without text output and entries
 * without an id or a context length return null.
 */
export function mapMartLLMModel(model: MartLLMModel): ModelInfo | null {
  const id = (model.id ?? '').trim();
  if (!id || model.available === false) {
    return null;
  }

  const output = toModalities(model.architecture?.output_modalities);
  if (output.length > 0 && !output.includes('text')) {
    return null;
  }

  const contextLength = toTokenCount(model.context_length);
  if (contextLength === 0) {
    return null;
  }
  const maxTokens = Math.min(toTokenCount(model.max_output_tokens) || MARTLLM_DEFAULT_MAX_TOKENS, contextLength);

  const rawInput = toModalities(model.architecture?.input_modalities);
  const attachment = rawInput.some(value => ATTACHMENT_INPUTS.has(value));
  const input = rawInput.filter(value => !ATTACHMENT_INPUTS.has(value));
  if (!input.includes('text')) {
    input.unshift('text');
  }
  const vision = model.supports_vision === true || input.includes('image');
  if (vision && !input.includes('image')) {
    input.push('image');
  }
  const modalities: ModelModalities = { input, output: ['text'] };

  const name = (model.display_name ?? '').trim() || id;

  return createModelInfo(
    id,
    name,
    contextLength,
    maxTokens,
    vision,
    model.supports_tools === true,
    model.supports_reasoning === true,
    ModelType.Chat,
    attachment ? { modalities, attachment } : { modalities },
  );
}

export class MartLLMProvider implements Provider {
  private apiUrl: string;
  private client: AxiosInstance;

  constructor(apiUrl: string) {
    this.apiUrl = apiUrl;
    this.client = axios.create({ timeout: 30_000 });
  }

  async fetchModels(): Promise<ModelInfo[]> {
    try {
      const response = await this.client.get<MartLLMResponse>(this.apiUrl);
      const models = response.data?.data;
      if (!Array.isArray(models)) {
        throw new Error('response has no data array');
      }
      return models
        .map(mapMartLLMModel)
        .filter((model): model is ModelInfo => model !== null);
    } catch (error) {
      throw new Error(
        `Failed to fetch MartLLM models: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  providerId(): string {
    return 'martllm';
  }

  providerName(): string {
    return 'MartLLM';
  }
}
