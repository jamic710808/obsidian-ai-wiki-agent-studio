import { createModels, createProvider } from '@earendil-works/pi-ai';
import { openaiCodexProvider } from '@earendil-works/pi-ai/providers/openai-codex';
import { openaiProvider } from '@earendil-works/pi-ai/providers/openai';
import { anthropicProvider } from '@earendil-works/pi-ai/providers/anthropic';
import { googleProvider } from '@earendil-works/pi-ai/providers/google';
import { googleAiUltraProvider } from '@earendil-works/pi-ai/providers/google-ai-ultra';
import { deepseekProvider } from '@earendil-works/pi-ai/providers/deepseek';
import { openrouterProvider } from '@earendil-works/pi-ai/providers/openrouter';
import { githubCopilotProvider } from '@earendil-works/pi-ai/providers/github-copilot';
import { xaiProvider } from '@earendil-works/pi-ai/providers/xai';
import { moonshotaiProvider } from '@earendil-works/pi-ai/providers/moonshotai';
import { kimiCodingProvider } from '@earendil-works/pi-ai/providers/kimi-coding';
import { zaiProvider } from '@earendil-works/pi-ai/providers/zai';
import { qwenTokenPlanProvider } from '@earendil-works/pi-ai/providers/qwen-token-plan';
import { mistralProvider } from '@earendil-works/pi-ai/providers/mistral';
import { groqProvider } from '@earendil-works/pi-ai/providers/groq';
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy';
import { openAIResponsesApi } from '@earendil-works/pi-ai/api/openai-responses.lazy';
import { anthropicMessagesApi } from '@earendil-works/pi-ai/api/anthropic-messages.lazy';
import { registerBunOAuthFlows } from '@earendil-works/pi-ai/bun-oauth';
import { BridgeError } from './diagnostics.mjs';

// 踩坑紀錄第 6 節：僅在 Node 後端靜態匯入 OAuth 實作，避免動態載入缺檔失敗
registerBunOAuthFlows();

const PROVIDER_FACTORIES = [
  openaiCodexProvider,
  googleAiUltraProvider,
  githubCopilotProvider,
  kimiCodingProvider,
  openaiProvider,
  anthropicProvider,
  googleProvider,
  deepseekProvider,
  xaiProvider,
  openrouterProvider,
  moonshotaiProvider,
  zaiProvider,
  qwenTokenPlanProvider,
  mistralProvider,
  groqProvider,
];

const PROVIDER_LABELS = {
  'openai-codex': 'ChatGPT Plus／Pro · Codex 訂閱',
  'google-ai-ultra': 'Google AI Ultra 訂閱',
  'github-copilot': 'GitHub Copilot 訂閱',
  'kimi-coding': 'Kimi Coding 訂閱',
  openai: 'OpenAI API',
  anthropic: 'Anthropic API',
  google: 'Google Gemini API',
  deepseek: 'DeepSeek API',
  xai: 'xAI Grok',
  openrouter: 'OpenRouter API',
  moonshotai: 'Moonshot AI / Kimi API',
  zai: 'Z.ai / GLM API',
  'qwen-token-plan': '通義千問 Qwen API',
  mistral: 'Mistral API',
  groq: 'Groq API',
};

function modelPriorityScore(model) {
  const id = String(model.id || '').toLowerCase();
  if (/(6\.3|5[.-]5\b|fable-5-2\b|gemini-4|grok-4\.7|k3\.1|glm-5\.4|qwen4|v4-pro)/.test(id)) return 5;
  if (/(6\.2|6\.1|fable-5-1\b|3\.8|grok-4\.6|\bk3\b|glm-5\.3|qwen3\.8|deepseek-flash)/.test(id)) return 4;
  if (/(gpt-6|5\.6|sonnet-5\b|opus-5\b|fable-5\b|3\.7|\bo3)/.test(id)) return 3;
  if (/(gpt-5\.|3\.5|3\.6|4[.-]8|4[.-]7|4[.-]6)/.test(id)) return 2;
  return 1;
}

export function makeModels(credentials) {
  // 停用隱式環境變數與外部全域 auth.json，由本系統加密 Vault 統一管理憑證
  const models = createModels({
    credentials,
    authContext: {
      env: async () => undefined,
      fileExists: async () => false,
    },
  });
  for (const factory of PROVIDER_FACTORIES) {
    models.setProvider(factory());
  }
  const luna = models.getModel('openai', 'gpt-6-luna');
  if (luna && (!luna.contextWindow || luna.contextWindow < 1_000_000)) {
    luna.contextWindow = 1_000_000;
  }
  return models;
}

export async function publicCatalog(models, credentials) {
  const providers = await Promise.all(
    models.getProviders().map(async (provider) => {
      const credential = await credentials?.read(provider.id);
      // 列舉目錄只讀取既有憑證狀態，絕不在此階段自動更新 Token
      const all = models.getModels(provider.id);
      const catalog = credential && provider.filterModels ? provider.filterModels(all, credential) : all;
      const textModels = catalog
        .filter((model) => Array.isArray(model.input) && model.input.includes('text'))
        .map((model) => ({
          id: model.id,
          name: model.name || model.id,
          image: model.input.includes('image'),
          reasoning: Boolean(model.reasoning),
        }))
        .sort((a, b) => {
          const diff = modelPriorityScore(b) - modelPriorityScore(a);
          return diff !== 0 ? diff : b.id.localeCompare(a.id);
        });
      return {
        id: provider.id,
        name: PROVIDER_LABELS[provider.id] || provider.name,
        apiKey: Boolean(provider.auth?.apiKey),
        oauth: Boolean(provider.auth?.oauth),
        subscription: Boolean(provider.auth?.oauth?.isSubscription),
        loginLabel: provider.auth?.oauth?.loginLabel || '帳號登入',
        configured: Boolean(credential),
        credentialType: credential?.type || null,
        models: textModels,
      };
    }),
  );

  const customCred = await credentials?.read('custom');
  return {
    providers,
    customConfigured: customCred?.type === 'api_key',
    libraryVersion: '1.10.0',
  };
}

export function registerCustomModel(models, config) {
  const protocol = config.protocol || 'openai-completions';
  const adapters = {
    'openai-completions': openAICompletionsApi,
    'openai-responses': openAIResponsesApi,
    'anthropic-messages': anthropicMessagesApi,
  };
  if (!adapters[protocol]) {
    throw new BridgeError('不支援此相容介面協定。', { status: 400, code: 'invalid_protocol' });
  }
  const baseUrl = String(config.baseUrl || '').trim().replace(/\/+$/, '');
  const model = {
    id: config.modelId,
    name: config.modelId,
    provider: 'custom',
    api: protocol,
    baseUrl,
    input: ['text'],
    reasoning: false,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 65536,
    maxTokens: 8192,
    ...(protocol === 'openai-completions'
      ? {
          compat: {
            supportsDeveloperRole: false,
            supportsStore: false,
            maxTokensField: 'max_tokens',
            supportsUsageInStreaming: false,
          },
        }
      : {}),
  };
  models.setProvider(
    createProvider({
      id: 'custom',
      name: '自訂相容模型',
      models: [model],
      api: adapters[protocol](),
      auth: {
        apiKey: {
          name: '使用者金鑰',
          resolve: async () => ({ auth: {} }),
        },
      },
    }),
  );
  return model;
}
