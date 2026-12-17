import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { BridgeError } from './diagnostics.mjs';
import { makeModels, registerCustomModel } from './models.mjs';

function isPrivateIp(address) {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0)) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a === 198
    );
  }
  const lower = address.toLowerCase();
  return (
    lower === '::' ||
    lower === '::1' ||
    lower.startsWith('fc') ||
    lower.startsWith('fd') ||
    lower.startsWith('fe8') ||
    lower.startsWith('fe9') ||
    lower.startsWith('fea') ||
    lower.startsWith('feb') ||
    lower.startsWith('ff') ||
    lower.startsWith('::ffff:')
  );
}

export function isLoopbackUrl(value) {
  try {
    const url = new URL(value);
    return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

export async function validateEndpoint(value, allowLocalCustom) {
  let url;
  try {
    url = new URL(String(value || '').trim());
  } catch {
    throw new BridgeError('請填寫完整的模型端點網址。', { status: 400, code: 'invalid_base_url' });
  }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.protocol !== 'https:' && !(allowLocalCustom && loopback && url.protocol === 'http:'))
  ) {
    throw new BridgeError(
      allowLocalCustom
        ? '遠端端點須使用 HTTPS；本機模型端點可使用 http://127.0.0.1 或 http://localhost。'
        : '自訂模型端點必須使用有效的 HTTPS 網址。',
      { status: 400, code: 'invalid_base_url_scheme' },
    );
  }
  if (!(allowLocalCustom && loopback)) {
    let addresses = [];
    try {
      addresses = await lookup(url.hostname.replace(/^\[|\]$/g, ''), { all: true });
    } catch {
      throw new BridgeError('無法解析自訂模型端點網域。', { status: 400, code: 'invalid_base_url_dns' });
    }
    if (!addresses.length || addresses.some(({ address }) => isPrivateIp(address))) {
      throw new BridgeError('遠端模式下禁止連線私人網路端點，請改用公開 HTTPS 服務。', {
        status: 400,
        code: 'private_endpoint_blocked',
      });
    }
  }
  return url.toString().replace(/\/+$/, '');
}

/**
 * 解析模型實例並完成授權檢查 / OAuth Token 更新。
 * 踩坑紀錄第 7.3 節：在任何串流 Header 送出前完成 getAuth() 與憑證更新。
 */
export async function prepareModel(config, service, signal) {
  const allowLocalCustom = service.allowLocalCustom === true;
  const authType = config.authType === 'oauth' ? 'oauth' : 'api_key';
  const providerId = String(config.providerId || '').trim();
  const modelId = String(config.modelId || '').trim();

  if (!providerId || !modelId) {
    throw new BridgeError('請先選擇模型供應商與模型識別碼。', {
      status: 400,
      code: 'model_not_selected',
      stage: 'model-auth',
    });
  }

  // oauth 使用與 Vault 綁定的共享 models 實例；api_key 使用獨立實例並注入金鑰
  const models = authType === 'oauth' ? service.models : makeModels(service.vault);
  let model;

  if (providerId === 'custom') {
    if (authType === 'oauth') {
      throw new BridgeError('自訂端點僅支援 API 金鑰或免金鑰本機端點。', {
        status: 400,
        code: 'invalid_auth_type',
        stage: 'model-auth',
      });
    }
    const safeUrl = await validateEndpoint(config.baseUrl, allowLocalCustom);
    model = registerCustomModel(models, { ...config, baseUrl: safeUrl });
  } else {
    model = models.getModel(providerId, modelId);
    if (!model) {
      throw new BridgeError('所選供應商目錄中找不到這個模型，請重新選擇。', {
        status: 400,
        code: 'model_not_found',
        stage: 'model-auth',
      });
    }
  }

  let apiKey = String(config.apiKey || '').trim();
  if (authType === 'api_key' && !apiKey) {
    const stored = await service.vault.read(providerId, { signal });
    if (stored?.type === 'api_key' && stored.key) {
      apiKey = stored.key;
    }
  }

  const keylessLocal = allowLocalCustom && providerId === 'custom' && isLoopbackUrl(model.baseUrl);
  if (authType === 'api_key' && !apiKey && !keylessLocal) {
    throw new BridgeError('請先設定並儲存此模型服務的 API 金鑰。', {
      status: 401,
      code: 'missing_api_key',
      stage: 'model-auth',
      category: 'authorization',
    });
  }

  let auth;
  if (authType === 'oauth') {
    const provider = models.getProvider(providerId);
    const credential = await service.vault.read(providerId, { signal });
    if (credential?.type !== 'oauth' || !provider?.auth?.oauth) {
      throw new BridgeError('請先完成此供應商的訂閱／帳號登入授權。', {
        status: 401,
        code: 'oauth_not_logged_in',
        stage: 'model-auth',
        category: 'authorization',
      });
    }
    try {
      auth = await models.getAuth(model, { signal });
    } catch (error) {
      if (error && typeof error === 'object') error.stage = 'model-auth';
      throw error;
    }
    if (!auth) {
      throw new BridgeError('訂閱授權尚未可用，請重新登入帳號。', {
        status: 401,
        code: 'oauth_auth_unavailable',
        stage: 'model-auth',
        category: 'authorization',
      });
    }
    const latestCred = await service.vault.read(providerId, { signal });
    const available = provider.filterModels
      ? provider.filterModels(models.getModels(providerId), latestCred)
      : models.getModels(providerId);
    if (!available.some((item) => item.id === model.id)) {
      throw new BridgeError('目前登入帳號無權使用這個模型，請改選其他可用模型。', {
        status: 403,
        code: 'model_permission_denied',
        stage: 'model-auth',
        category: 'permission',
      });
    }
  }

  const streamOptions = {
    ...(authType === 'api_key' ? { apiKey: apiKey || 'local-keyless' } : auth?.auth || {}),
    ...(model.reasoning && ['low', 'medium', 'high'].includes(config.reasoning)
      ? { reasoning: config.reasoning }
      : {}),
    ...(providerId === 'openai-codex' ? { transport: 'sse' } : {}),
  };

  return { models, model, streamOptions };
}

export async function runStreamInference({
  prepared,
  systemPrompt,
  userPrompt,
  maxTokens = 3500,
  signal,
  onDelta,
}) {
  const { models, model, streamOptions } = prepared;
  const context = {
    systemPrompt,
    messages: [{ role: 'user', content: userPrompt, timestamp: Date.now() }],
  };

  const effectiveMaxTokens =
    Number.isFinite(model?.maxTokens) && model.maxTokens > 0
      ? Math.min(maxTokens, model.maxTokens)
      : maxTokens;

  const stream = models.streamSimple(model, context, {
    ...streamOptions,
    maxTokens: effectiveMaxTokens,
    signal,
  });

  let fullText = '';
  for await (const event of stream) {
    if (event.type === 'text_delta' && event.delta) {
      fullText += event.delta;
      await onDelta?.(event.delta);
    }
  }
  const response = await stream.result();
  if (response.stopReason === 'error' || response.stopReason === 'aborted') {
    const err = new Error(response.errorMessage || response.stopReason);
    err.stage = 'model-stream';
    throw err;
  }
  if (!fullText.trim()) {
    // 部分相容實作在非 text_delta 事件中回傳 content
    const fallbackText = (response.content || [])
      .filter((part) => part.type === 'text' && part.text)
      .map((part) => part.text)
      .join('');
    if (fallbackText.trim()) {
      fullText = fallbackText;
      await onDelta?.(fallbackText);
    }
  }
  if (!fullText.trim()) {
    throw new BridgeError('模型未回傳有效文字內容。', {
      status: 502,
      code: 'empty_model_response',
      stage: 'model-stream',
    });
  }
  return {
    text: fullText,
    modelName: model.name || model.id,
    stopReason: response.stopReason || null,
    usage: response.usage || null,
  };
}
