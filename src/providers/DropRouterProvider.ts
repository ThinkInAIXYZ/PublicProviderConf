import axios, { AxiosInstance } from 'axios';
import { Provider } from './Provider';
import { createModelInfo, ModelInfo, ModelModalities, ModelType } from '../models/model-info';

export interface DropRouterModel {
  id?: string;
  name?: string | null;
  type?: string | null;
  status?: string | null;
  context_length?: number | null;
  capabilities?: {
    max_output_tokens?: number | null;
    tools?: boolean | null;
    settings?: {
      reasoning_effort?: string[] | null;
    } | null;
    input_modalities?: string[] | null;
  } | null;
}

interface DropRouterResponse {
  data?: DropRouterModel[] | null;
}

function toTokenCount(value?: number | null): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

/**
 * Maps one entry of DropRouter's public model list to a chat model.
 * The list mixes chat, image, video and embedding models. Only live entries
 * with `type: "chat"` and both token limits are kept; the rest return null.
 */
export function mapDropRouterModel(model: DropRouterModel): ModelInfo | null {
  const id = (model.id ?? '').trim();
  if (!id || model.type !== 'chat' || (model.status && model.status !== 'live')) {
    return null;
  }

  const contextLength = toTokenCount(model.context_length);
  const maxTokens = Math.min(toTokenCount(model.capabilities?.max_output_tokens), contextLength);
  if (maxTokens === 0) {
    return null;
  }

  const input = ['text'];
  for (const value of model.capabilities?.input_modalities ?? []) {
    const modality = value.trim().toLowerCase();
    if (modality && !input.includes(modality)) {
      input.push(modality);
    }
  }
  const modalities: ModelModalities = { input, output: ['text'] };
  const efforts = model.capabilities?.settings?.reasoning_effort ?? [];

  return createModelInfo(
    id,
    (model.name ?? '').trim() || id,
    contextLength,
    maxTokens,
    input.includes('image'),
    model.capabilities?.tools === true,
    efforts.some(effort => effort !== 'none'),
    ModelType.Chat,
    { modalities },
  );
}

export class DropRouterProvider implements Provider {
  private apiUrl: string;
  private client: AxiosInstance;

  constructor(apiUrl: string) {
    this.apiUrl = apiUrl;
    this.client = axios.create({ timeout: 30_000 });
  }

  async fetchModels(): Promise<ModelInfo[]> {
    try {
      const response = await this.client.get<DropRouterResponse>(this.apiUrl);
      const models = response.data?.data;
      if (!Array.isArray(models)) {
        throw new Error('the response has no "data" array');
      }
      return models
        .map(mapDropRouterModel)
        .filter((model): model is ModelInfo => model !== null);
    } catch (error) {
      throw new Error(
        `Failed to fetch DropRouter models: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  providerId(): string {
    return 'droprouter';
  }

  providerName(): string {
    return 'DropRouter';
  }
}
