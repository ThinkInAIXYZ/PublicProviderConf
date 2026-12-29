export interface ProviderConfig {
  apiUrl: string;
  apiKeyEnv?: string;
  apiKey?: string;
  rateLimit?: number;
  timeout?: number;
  
  getApiKey(): string | undefined;
}

export interface AppConfig {
  providers: Record<string, ProviderConfig>;
}

export function loadConfig(): AppConfig {
  return getDefaultConfig();
}

function createProviderConfig(
  apiUrl: string,
  apiKeyEnv?: string,
  rateLimit?: number,
  timeout?: number
): ProviderConfig {
  return {
    apiUrl,
    apiKeyEnv,
    rateLimit,
    timeout,
    getApiKey: function() {
      // Priority: direct config > environment variable
      if (this.apiKey) {
        return this.apiKey;
      }
      
      if (this.apiKeyEnv) {
        return process.env[this.apiKeyEnv];
      }
      
      return undefined;
    }
  };
}

export function getDefaultConfig(): AppConfig {
  const providers: Record<string, ProviderConfig> = {};
  
  providers['ppinfra'] = createProviderConfig(
    'https://api.ppinfra.com/openai/v1/models',
    undefined,
    10,
    30
  );
  
  providers['tokenflux'] = createProviderConfig(
    'https://tokenflux.ai/v1/models',
    undefined,
    10,
    30
  );

  providers['custom-provider'] = createProviderConfig(
    'manual-templates/custom-provider-overrides.json',
    undefined,
    5,
    30
  );

  providers['aihubmix'] = createProviderConfig(
    'https://aihubmix.com/api/v1/models',
    undefined,
    10,
    30
  );

  providers['openrouter'] = createProviderConfig(
    'https://openrouter.ai/api/v1/models',
    undefined,
    10,
    30
  );

  providers['zenmux'] = createProviderConfig(
    'https://zenmux.ai/api/v1/models',
    undefined,
    10,
    30
  );

  providers['jiekou'] = createProviderConfig(
    'https://api.jiekou.ai/openai/models',
    undefined,
    10,
    30
  );

  providers['cheaper-inference'] = createProviderConfig(
    'https://api.cheaperinference.com/public/models',
    undefined,
    10,
    30
  );

  providers['impact-relay'] = createProviderConfig(
    'https://api.impact-relay.com/v1/models',
    undefined,
    10,
    30
  );

  providers['atlara'] = createProviderConfig(
    'https://api.atlara.ai/v1/model-catalogue',
    undefined,
    10,
    30
  );

  providers['droprouter'] = createProviderConfig(
    'https://droprouter.com/v1/models',
    undefined,
    10,
    30
  );

  providers['martllm'] = createProviderConfig(
    'https://api.martllm.com/v1/models',
    undefined,
    10,
    30
  );

  providers['ollama'] = createProviderConfig(
    'manual-templates/ollama.json',
    undefined,
    5,
    30
  );

  providers['siliconflow'] = createProviderConfig(
    'manual-templates/siliconflow.json',
    undefined,
    5,
    30
  );

  providers['groq'] = createProviderConfig(
    'https://api.groq.com/openai/v1/models',
    'GROQ_API_KEY',
    10,
    30
  );
  
  return { providers };
}
