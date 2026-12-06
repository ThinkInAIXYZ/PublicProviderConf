import axios, { AxiosInstance } from 'axios';
import { Provider } from './Provider';
import { createModelInfo, ModelInfo, ModelModalities, ModelType } from '../models/model-info';

export interface ImpactRelayModel {
  id?: string;
  display_name?: string | null;
  context_length?: number | null;
  max_output_tokens?: number | null;
  capabilities?: string[] | null;
  architecture?: {
    input_modalities?: string[] | null;
    output_modalities?: string[] | null;
  } | null;
}

interface ImpactRelayResponse {
  data?: ImpactRelayModel[] | null;
}

function toTokenCount(value?: number | null): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

function toModalities(values?: string[] | null): string[] {
  return (values ?? []).map(value => value.trim().toLowerCase()).filter(value => value.length > 0);
}

/**
 * Maps one entry of the public model list to a chat model.
 * Models without text output or without a context length return null.
 */
export function mapImpactRelayModel(model: ImpactRelayModel): ModelInfo | null {
  const id = (model.id ?? '').trim();
  if (!id) {
    return null;
  }

  const output = toModalities(model.architecture?.output_modalities);
  if (output.length > 0 && !output.includes('text')) {
    return null;
  }

  let contextLength = toTokenCount(model.context_length);
  let maxTokens = toTokenCount(model.max_output_tokens);
  if (contextLength === 0 && maxTokens > 0) {
    contextLength = maxTokens;
  } else if (maxTokens === 0 && contextLength > 0) {
    maxTokens = contextLength;
  }
  if (contextLength === 0) {
    return null;
  }
  if (maxTokens > contextLength) {
    maxTokens = contextLength;
  }

  const capabilities = new Set(toModalities(model.capabilities));
  const input = toModalities(model.architecture?.input_modalities);
  if (!input.includes('text')) {
    input.unshift('text');
  }
  const vision = capabilities.has('vision') || input.includes('image');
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
    capabilities.has('tools'),
    capabilities.has('reasoning'),
    ModelType.Chat,
    { modalities },
  );
}

export class ImpactRelayProvider implements Provider {
  private apiUrl: string;
  private client: AxiosInstance;

  constructor(apiUrl: string) {
    this.apiUrl = apiUrl;
    this.client = axios.create();
  }

  async fetchModels(): Promise<ModelInfo[]> {
    try {
      const response = await this.client.get<ImpactRelayResponse>(this.apiUrl);
      const models = Array.isArray(response.data?.data) ? response.data.data : [];
      return models
        .map(mapImpactRelayModel)
        .filter((model): model is ModelInfo => model !== null);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn('⚠️  Failed to fetch Impact Relay models, returning empty list', reason);
      return [];
    }
  }

  providerId(): string {
    return 'impact-relay';
  }

  providerName(): string {
    return 'Impact Relay';
  }
}
