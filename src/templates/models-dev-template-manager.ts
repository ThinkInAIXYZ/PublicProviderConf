import { promises as fs } from 'fs';
import { join } from 'path';
import {
  ModelsDevApiResponse,
  ModelsDevModel,
  ModelsDevProvider,
  ModelsDevLimit,
  normalizeLimitValues,
} from '../models/models-dev';
import { cloneExtraCapabilities } from '../models/extra-capabilities';
import { normalizeModelToggles } from '../utils/toggles';

function mergeObjects<T extends Record<string, any> | undefined>(
  base: T,
  override: T,
  fillUndefined = false,
): T {
  if (!base && !override) {
    return undefined as T;
  }
  if (!base) {
    return (override ? { ...override } : undefined) as T;
  }
  if (!override) {
    return (base ? { ...base } : undefined) as T;
  }
  const fields = fillUndefined
    ? Object.fromEntries(Object.entries(override).filter(([, value]) => value !== undefined))
    : override;
  return { ...base, ...fields } as T;
}

function mergeStringArrays(base?: string[], override?: string[]): string[] | undefined {
  if (!base && !override) {
    return undefined;
  }

  const seen = new Set<string>();
  const result: string[] = [];

  const addValues = (values?: string[]) => {
    if (!values) {
      return;
    }
    for (const value of values) {
      if (!seen.has(value)) {
        seen.add(value);
        result.push(value);
      }
    }
  };

  addValues(base);
  addValues(override);

  return result;
}

function sanitizeProviderLike(
  provider: ModelsDevProvider,
): ModelsDevProvider & Record<string, unknown> {
  const sanitized = { ...provider } as ModelsDevProvider & Record<string, unknown>;
  delete sanitized.env;
  delete sanitized.npm;
  return sanitized;
}

type ModelsDevModelRecord = ModelsDevModel & Record<string, unknown>;

function moveTokenFieldsToLimit(model: ModelsDevModelRecord): void {
  const hasContextLength = model.context_length !== undefined;
  const hasMaxOutputTokens = model.max_output_tokens !== undefined;

  if (!hasContextLength && !hasMaxOutputTokens) {
    return;
  }

  const limit: ModelsDevLimit = {
    ...(model.limit ?? {}),
  };

  if (hasContextLength) {
    limit.context = model.context_length;
    delete model.context_length;
  }

  if (hasMaxOutputTokens) {
    limit.output = model.max_output_tokens;
    delete model.max_output_tokens;
  }

  model.limit = normalizeLimitValues(limit);
}

function applyCapabilitiesToFlags(model: ModelsDevModelRecord): void {
  const capabilities = model.capabilities;
  if (capabilities && typeof capabilities === 'object') {
    const caps = capabilities as Record<string, unknown>;

    if (model.vision === undefined && typeof caps.vision === 'boolean') {
      model.vision = caps.vision;
    }

    if (typeof caps.reasoning === 'boolean') {
      if (!model.reasoning) {
        model.reasoning = { supported: caps.reasoning };
      } else if (
        typeof model.reasoning === 'object' && model.reasoning.supported === undefined
      ) {
        model.reasoning.supported = caps.reasoning;
      }
    }

    if (model.attachment === undefined && typeof caps.attachments === 'boolean') {
      model.attachment = caps.attachments;
    }

    if (model.tool_call === undefined) {
      const toolCall =
        typeof caps.tool_calling === 'boolean'
          ? caps.tool_calling
          : typeof caps.function_calling === 'boolean'
            ? caps.function_calling
            : undefined;

      if (typeof toolCall === 'boolean') {
        model.tool_call = toolCall;
      }
    }
  }

  // Normalize toggle fields (reasoning/search) based on supported/default rule
  normalizeModelToggles(model as unknown as Record<string, unknown>);

  delete (model as any).capabilities;
}

function cloneModel(model: ModelsDevModel): ModelsDevModelRecord {
  const cloned = { ...model } as ModelsDevModelRecord;

  cloned.metadata = model.metadata ? { ...model.metadata } : undefined;
  cloned.modalities = model.modalities ? { ...model.modalities } : undefined;
  cloned.cost = model.cost ? { ...model.cost } : undefined;
  cloned.limit = model.limit ? { ...model.limit } : undefined;
  cloned.extra_capabilities = cloneExtraCapabilities(model.extra_capabilities);

  applyCapabilitiesToFlags(cloned);

  return cloned;
}

function mergeModels(
  base: ModelsDevModel[] = [],
  override: ModelsDevModel[] = [],
  preferBase = false,
): ModelsDevModel[] {
  if (!override.length) {
    return base.slice();
  }

  const merged = new Map<string, ModelsDevModel>();

  for (const model of base) {
    if (!model.id) {
      continue;
    }
    merged.set(model.id, cloneModel(model));
  }

  for (const model of override) {
    if (!model.id) {
      continue;
    }
    const existing = merged.get(model.id);
    if (existing) {
      const [fallback, preferred] = preferBase ? [model, existing] : [existing, model];
      const combined = {
        ...fallback,
        ...preferred,
      } as ModelsDevModelRecord;

      if (preferBase) {
        // Live serializers emit undefined for absent optional fields.
        for (const [key, value] of Object.entries(fallback)) {
          if (combined[key] === undefined) {
            combined[key] = value;
          }
        }
      }
      combined.metadata = mergeObjects(fallback.metadata, preferred.metadata, preferBase);
      combined.modalities = mergeObjects(fallback.modalities, preferred.modalities, preferBase);
      combined.cost = mergeObjects(fallback.cost, preferred.cost, preferBase);
      combined.limit = mergeObjects(fallback.limit, preferred.limit, preferBase);
      combined.extra_capabilities = mergeObjects(fallback.extra_capabilities, preferred.extra_capabilities, preferBase);

      applyCapabilitiesToFlags(combined);

      merged.set(model.id, combined as ModelsDevModel);
    } else {
      merged.set(model.id, cloneModel(model));
    }
  }

  return Array.from(merged.values());
}

export function mergeProviderWithTemplate(
  provider: ModelsDevProvider,
  template?: ModelsDevProvider,
  { preferProviderModels = false }: { preferProviderModels?: boolean } = {},
): ModelsDevProvider {
  if (!template) {
    return sanitizeProviderLike(provider) as ModelsDevProvider;
  }

  const sanitizedProvider = sanitizeProviderLike(provider);
  const sanitizedTemplate = sanitizeProviderLike(template);

  const merged = {
    ...sanitizedProvider,
    ...sanitizedTemplate,
  } as ModelsDevProvider & Record<string, unknown>;

  merged.metadata = mergeObjects(sanitizedProvider.metadata, sanitizedTemplate.metadata);
  merged.models = preferProviderModels
    // Keep live order and live fields while using the template for undeclared data.
    ? mergeModels(sanitizedProvider.models, sanitizedTemplate.models, true)
    : mergeModels(sanitizedProvider.models, sanitizedTemplate.models);
  merged.tags = mergeStringArrays(sanitizedProvider.tags, sanitizedTemplate.tags);

  return merged as ModelsDevProvider;
}

function ensureProviderDefaults(providerId: string, template: Partial<ModelsDevProvider>): ModelsDevProvider {
  const id = template.id?.trim();
  if (!id) {
    throw new Error(`Template is missing required provider id (file: ${providerId})`);
  }

  const name = template.name?.trim() || template.display_name?.trim() || id;

  const models: ModelsDevModel[] = [];
  for (const model of template.models ?? []) {
    try {
      models.push(ensureModelDefaults(model, id));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`⚠️  Skipping template model for provider ${id}: ${message}`);
    }
  }

  const normalized = {
    ...template,
    id,
    name,
    display_name: template.display_name?.trim() || name,
    models,
  } as ModelsDevProvider & Record<string, unknown>;

  normalized.tags = template.tags ? [...template.tags] : undefined;
  normalized.metadata = template.metadata ? { ...template.metadata } : undefined;

  return normalized as ModelsDevProvider;
}

function ensureModelDefaults(model: Partial<ModelsDevModel>, providerId: string): ModelsDevModel {
  const id = model.id?.trim();
  if (!id) {
    throw new Error(`missing required model id (provider: ${providerId})`);
  }

  const name = model.name?.trim() || model.display_name?.trim() || id;
  const normalized = {
    ...model,
    id,
    name,
    display_name: model.display_name?.trim() || name,
  } as ModelsDevModelRecord;

  normalized.metadata = model.metadata ? { ...model.metadata } : undefined;
  normalized.modalities = model.modalities ? { ...model.modalities } : undefined;
  normalized.cost = model.cost ? { ...model.cost } : undefined;
  normalized.limit = model.limit ? { ...model.limit } : undefined;
  normalized.extra_capabilities = cloneExtraCapabilities(model.extra_capabilities);
  moveTokenFieldsToLimit(normalized);

  applyCapabilitiesToFlags(normalized);

  return normalized as ModelsDevModel;
}

export class ModelsDevTemplateManager {
  constructor(private readonly templatesDir: string = 'manual-templates') {}

  async loadAllTemplates(): Promise<Map<string, ModelsDevProvider>> {
    try {
      const entries = await fs.readdir(this.templatesDir, { withFileTypes: true });
      const templates = new Map<string, ModelsDevProvider>();

      for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith('.json')) {
          continue;
        }
        if (entry.name.endsWith('-overrides.json')) {
          continue;
        }

        const filePath = join(this.templatesDir, entry.name);
        const raw = await fs.readFile(filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<ModelsDevProvider>;
        const providerId = entry.name.replace(/\.json$/, '');

        try {
          const normalized = ensureProviderDefaults(providerId, parsed);
          templates.set(normalized.id, normalized);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          console.warn(`⚠️  Skipping template provider from ${entry.name}: ${message}`);
        }
      }

      return templates;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return new Map();
      }
      throw error;
    }
  }

  rebuildProviders(
    original: ModelsDevApiResponse['providers'],
    providers: Record<string, ModelsDevProvider>
  ): ModelsDevApiResponse['providers'] {
    if (Array.isArray(original)) {
      return Object.values(providers);
    }

    return providers;
  }
}
