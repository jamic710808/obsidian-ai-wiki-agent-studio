import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cancelCodexDevice, pendingCodexState, pollCodexDevice, startCodexDevice } from './codex-auth.mjs';
import { BridgeError, classifyError, createRequestId, logSafeDiagnostic } from './diagnostics.mjs';
import { isLoopbackUrl, prepareModel, runStreamInference, validateEndpoint } from './inference.mjs';
import { makeModels, publicCatalog } from './models.mjs';
import { LoginManager } from './oauth.mjs';
import { CredentialVault } from './vault.mjs';

const BRIDGE_ROOT = fileURLToPath(new URL('.', import.meta.url));
const DEFAULT_DATA_DIR = join(BRIDGE_ROOT, '..', 'data', 'ai-vault');
const VAULT_DIR = process.env.LMWK_AI_VAULT_DIR || DEFAULT_DATA_DIR;
const BIND_HOST = process.env.LMWK_AI_BRIDGE_HOST || '127.0.0.1';
const BIND_PORT = Number(process.env.LMWK_AI_BRIDGE_PORT || 8766);
const BRIDGE_TOKEN = process.env.LMWK_AI_BRIDGE_TOKEN || '';
const ALLOW_LOCAL_CUSTOM = process.env.LMWK_ALLOW_LOCAL_CUSTOM !== 'false';
const ALLOWED_RETURN_ORIGINS = new Set(
  [
    'http://127.0.0.1:8765',
    'http://localhost:8765',
    'http://127.0.0.1:5173',
    'http://localhost:5173',
    ...(process.env.LMWK_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  ],
);

await mkdir(VAULT_DIR, { recursive: true });
const devicePath = join(VAULT_DIR, 'device-id');
try {
  await writeFile(devicePath, randomUUID(), { flag: 'wx', mode: 0o600 });
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
}
const deviceId = (await readFile(devicePath, 'utf8')).trim();

const vault = new CredentialVault(VAULT_DIR);
const models = makeModels(vault);
const login = new LoginManager(models, deviceId, ALLOWED_RETURN_ORIGINS);

// 若環境變數有預先提供 DEEPSEEK_API_KEY 且 Vault 尚未存過 DeepSeek 金鑰，啟動時自動匯入一次（不覆蓋使用者手動修改）
if (process.env.DEEPSEEK_API_KEY && !(await vault.read('deepseek'))) {
  await vault.modify('deepseek', async () => ({
    type: 'api_key',
    key: process.env.DEEPSEEK_API_KEY.trim(),
  }));
}

const service = {
  vault,
  models,
  login,
  allowLocalCustom: ALLOW_LOCAL_CUSTOM,
};

function authorizedRequest(req) {
  if (!BRIDGE_TOKEN) return true;
  const incoming = req.headers['x-bridge-token'];
  if (typeof incoming !== 'string') return false;
  const a = Buffer.from(incoming, 'utf8');
  const b = Buffer.from(BRIDGE_TOKEN, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

async function readJsonBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16_000_000) {
      throw new BridgeError('請求內容過大。', { status: 413, code: 'payload_too_large' });
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw new BridgeError('JSON 格式不正確。', { status: 400, code: 'invalid_json' });
  }
}

function sendJson(res, status, value) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(value));
}

async function buildCatalogPayload() {
  const catalog = await publicCatalog(models, vault);
  const pendingCodex = await pendingCodexState(vault);
  return {
    ...catalog,
    allowLocalCustom: ALLOW_LOCAL_CUSTOM,
    pendingCodex,
  };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const path = url.pathname;
  const requestId = req.headers['x-request-id'] || createRequestId();
  res.setHeader('X-AI-Request-Id', String(requestId));

  if (path === '/health' && req.method === 'GET') {
    return sendJson(res, 200, { status: 'ok', service: 'ff-llm-wiki-ai-bridge', version: '0.1.0' });
  }

  if (!authorizedRequest(req)) {
    return sendJson(res, 401, { error: { code: 'unauthorized_bridge', message: '未授權的內部請求' } });
  }

  let stage = 'request';
  let providerForLog = 'unknown';
  let modelForLog = 'unknown';

  try {
    if (path === '/catalog' && req.method === 'GET') {
      return sendJson(res, 200, await buildCatalogPayload());
    }

    const body = req.method === 'POST' ? await readJsonBody(req) : {};
    const cfg = body?.config || body || {};
    providerForLog = String(cfg.providerId || 'unknown');
    modelForLog = String(cfg.modelId || 'unknown');

    if (path === '/save' && req.method === 'POST') {
      const authType = cfg.authType === 'oauth' ? 'oauth' : 'api_key';
      const providerId = String(cfg.providerId || '').trim();
      const modelId = String(cfg.modelId || '').trim();
      if (!providerId || !modelId) {
        throw new BridgeError('請選擇模型供應商與模型識別碼。', { status: 400, code: 'invalid_config' });
      }
      let safeBaseUrl = '';
      if (providerId === 'custom') {
        if (authType !== 'api_key') {
          throw new BridgeError('自訂端點請使用 API 金鑰或本機免金鑰模式。', { status: 400, code: 'invalid_auth_type' });
        }
        safeBaseUrl = await validateEndpoint(cfg.baseUrl, ALLOW_LOCAL_CUSTOM);
      } else {
        const provider = models.getProvider(providerId);
        if (!provider || !models.getModel(providerId, modelId)) {
          throw new BridgeError('請從供應商目錄選擇有效的模型。', { status: 400, code: 'invalid_model' });
        }
        if (authType === 'oauth' && !provider.auth?.oauth) {
          throw new BridgeError('此供應商不支援訂閱／帳號登入。', { status: 400, code: 'oauth_unsupported' });
        }
      }

      if (authType === 'api_key') {
        const apiKey = String(cfg.apiKey || '').trim();
        const existingCred = await vault.read(providerId);
        const keylessLocal = ALLOW_LOCAL_CUSTOM && providerId === 'custom' && isLoopbackUrl(safeBaseUrl);
        if (!apiKey && existingCred?.type !== 'api_key' && !keylessLocal) {
          throw new BridgeError('請輸入此服務的 API 金鑰。', { status: 400, code: 'missing_api_key' });
        }
        if (apiKey) {
          if (/[\r\n]/.test(apiKey) || apiKey.length < 8) {
            throw new BridgeError('API 金鑰格式不完整或包含無效字元。', { status: 400, code: 'invalid_api_key' });
          }
          await vault.modify(providerId, async () => ({ type: 'api_key', key: apiKey }));
        }
      } else {
        const existingCred = await vault.read(providerId);
        if (existingCred?.type !== 'oauth') {
          throw new BridgeError('請先完成所選模型的帳號授權登入。', { status: 401, code: 'oauth_not_logged_in' });
        }
      }

      return sendJson(res, 200, {
        saved: true,
        normalizedBaseUrl: safeBaseUrl,
        catalog: await buildCatalogPayload(),
      });
    }

    if (path === '/logout' && req.method === 'POST') {
      const providerId = String(body.providerId || '').trim();
      if (!providerId) {
        throw new BridgeError('缺少供應商識別碼。', { status: 400, code: 'invalid_provider' });
      }
      if (providerId === 'openai-codex') {
        await cancelCodexDevice(vault);
      }
      for (const session of login.sessions.values()) {
        if (session.providerId === providerId) login.cancel(session.id);
      }
      await vault.delete(providerId);
      return sendJson(res, 200, { ok: true, catalog: await buildCatalogPayload() });
    }

    if (path === '/codex/start' && req.method === 'POST') {
      stage = 'device-code';
      return sendJson(res, 200, await startCodexDevice(vault));
    }

    if (path === '/codex/poll' && req.method === 'POST') {
      stage = 'device-poll';
      const result = await pollCodexDevice(vault, String(body.flowId || '').trim());
      return sendJson(res, 200, { ...result, catalog: await buildCatalogPayload() });
    }

    if (path === '/codex/cancel' && req.method === 'POST') {
      await cancelCodexDevice(vault, String(body.flowId || '').trim());
      return sendJson(res, 200, { cancelled: true });
    }

    if (path === '/oauth/start' && req.method === 'POST') {
      const id = login.start(String(body.providerId || '').trim(), body.returnUrl);
      return sendJson(res, 200, { id });
    }

    if (path === '/oauth/status' && req.method === 'GET') {
      const id = url.searchParams.get('id') || '';
      const status = login.get(id);
      if (status.status === 'complete') {
        return sendJson(res, 200, { ...status, catalog: await buildCatalogPayload() });
      }
      return sendJson(res, 200, status);
    }

    if (path === '/oauth/reply' && req.method === 'POST') {
      login.reply(String(body.id || ''), String(body.promptId || ''), String(body.value || '').trim());
      return sendJson(res, 200, { ok: true });
    }

    if (path === '/oauth/cancel' && req.method === 'POST') {
      login.cancel(String(body.id || ''));
      return sendJson(res, 200, { ok: true });
    }

    if (path === '/test' && req.method === 'POST') {
      const started = performance.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 35_000);
      try {
        stage = 'model-auth';
        const prepared = await prepareModel(cfg, service, controller.signal);
        stage = 'model-stream';
        const result = await runStreamInference({
          prepared,
          systemPrompt: '使用繁體中文，簡短回覆「AI 連線成功」。',
          userPrompt: '請回覆：AI 連線成功。',
          maxTokens: 80,
          signal: controller.signal,
        });
        return sendJson(res, 200, {
          available: true,
          latencyMs: Math.round(performance.now() - started),
          modelName: result.modelName,
          message: `連線可用：${result.text.trim().slice(0, 80)}`,
          requestId,
        });
      } finally {
        clearTimeout(timer);
      }
    }

    if (path === '/compile' && req.method === 'POST') {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 360_000);
      try {
        stage = 'model-auth';
        const prepared = await prepareModel(cfg, service, controller.signal);
        stage = 'model-stream';
        const result = await runStreamInference({
          prepared,
          systemPrompt: String(body.systemPrompt || ''),
          userPrompt: String(body.userPrompt || ''),
          maxTokens: Number(body.maxTokens || 64000),
          signal: controller.signal,
        });
        return sendJson(res, 200, {
          text: result.text,
          modelName: result.modelName,
          stopReason: result.stopReason,
          requestId,
        });
      } finally {
        clearTimeout(timer);
      }
    }

    if (path === '/chat' && req.method === 'POST') {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 180_000);
      const onClose = () => {
        if (!res.writableEnded) controller.abort();
      };
      req.on('close', onClose);
      const emit = (event) => {
        if (res.destroyed || res.writableEnded) return;
        if (!res.headersSent) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
          res.setHeader('X-Accel-Buffering', 'no');
        }
        res.write(JSON.stringify(event) + '\n');
      };

      try {
        stage = 'model-auth';
        // 踩坑紀錄第 7.3 節：在送出任何串流 Header 前完成授權解析與 Token 更新
        const prepared = await prepareModel(cfg, service, controller.signal);
        stage = 'model-stream';
        const result = await runStreamInference({
          prepared,
          systemPrompt: String(body.systemPrompt || ''),
          userPrompt: String(body.userPrompt || ''),
          maxTokens: Number(body.maxTokens || 3500),
          signal: controller.signal,
          onDelta: (delta) => emit({ type: 'delta', text: delta }),
        });
        emit({ type: 'done', modelName: result.modelName, requestId });
        res.end();
        return;
      } catch (error) {
        const info = classifyError(error, stage);
        logSafeDiagnostic({
          requestId,
          action: 'chat',
          provider: providerForLog,
          model: modelForLog,
          ...info,
        });
        if (res.headersSent) {
          emit({ type: 'error', ...info, requestId });
          res.end();
          return;
        }
        return sendJson(res, info.status, { error: { ...info, requestId } });
      } finally {
        clearTimeout(timer);
        req.off('close', onClose);
      }
    }

    return sendJson(res, 404, { error: { code: 'not_found', message: '找不到此 AI 橋接端點' } });
  } catch (error) {
    const info = classifyError(error, stage);
    logSafeDiagnostic({
      requestId,
      action: path,
      provider: providerForLog,
      model: modelForLog,
      ...info,
    });
    if (!res.headersSent) {
      return sendJson(res, info.status, { error: { ...info, requestId } });
    }
  }
});

server.listen(BIND_PORT, BIND_HOST, () => {
  console.log(`ff-llm-wiki ai-bridge listening on http://${BIND_HOST}:${BIND_PORT}`);
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    login.shutdown();
    server.close(() => process.exit(0));
  });
}
