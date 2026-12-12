import axios, { AxiosInstance } from 'axios';
import { Provider } from './Provider';
import { createModelInfo, ModelInfo, ModelModalities, ModelType } from '../models/model-info';

export interface AtlaraModel {
  model_id?: string;
  capabilities?: string[] | null;
  context_window?: number | null;
  type?: string | null;
  deprecated?: boolean | null;
}

interface AtlaraResponse {
  data?: AtlaraModel[] | null;
}

/**
 * The public catalogue has no output limit, so chat models get the same
 * 8192-token default the OpenRouter provider uses when a limit is missing.
 */
export const ATLARA_DEFAULT_MAX_TOKENS = 8192;

function toTokenCount(value?: number | null): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

/**
 * Maps one entry of Atlara's public model catalogue to a chat model.
 * Entries without the `chat` capability, deprecated entries and entries
 * without a context window return null.
 */
export function mapAtlaraModel(model: AtlaraModel): ModelInfo | null {
  const id = (model.model_id ?? '').trim();
  if (!id || model.deprecated === true) {
    return null;
  }

  const capabilities = new Set(
    (model.capabilities ?? []).map(value => value.trim().toLowerCase()).filter(value => value.length > 0),
  );
  if (!capabilities.has('chat')) {
    return null;
  }

  const contextLength = toTokenCount(model.context_window);
  if (contextLength === 0) {
    return null;
  }
  const maxTokens = Math.min(ATLARA_DEFAULT_MAX_TOKENS, contextLength);

  const vision = capabilities.has('vision');
  const modalities: ModelModalities = {
    input: vision ? ['text', 'image'] : ['text'],
    output: ['text'],
  };

  return createModelInfo(
    id,
    id,
    contextLength,
    maxTokens,
    vision,
    capabilities.has('tool_use'),
    capabilities.has('reasoning'),
    ModelType.Chat,
    { modalities, openWeights: model.type === 'open' },
  );
}

export class AtlaraProvider implements Provider {
  private apiUrl: string;
  private client: AxiosInstance;

  constructor(apiUrl: string) {
    this.apiUrl = apiUrl;
    this.client = axios.create();
  }

  async fetchModels(): Promise<ModelInfo[]> {
    try {
      const response = await this.client.get<AtlaraResponse>(this.apiUrl);
      const models = Array.isArray(response.data?.data) ? response.data.data : [];
      return models
        .map(mapAtlaraModel)
        .filter((model): model is ModelInfo => model !== null);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn('⚠️  Failed to fetch Atlara models, returning empty list', reason);
      return [];
    }
  }

  providerId(): string {
    return 'atlara';
  }

  providerName(): string {
    return 'Atlara';
  }
}
