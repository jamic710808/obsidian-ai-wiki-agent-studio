import { randomUUID } from 'node:crypto';
import { BridgeError } from './diagnostics.mjs';

const CLIENT_ID = 'app_EMoamEEZ73f0CkXaXp7hrann';
const AUTH_BASE = 'https://auth.openai.com';
const PENDING_KEY = '__codex_pending__';
export const VERIFICATION_URI = `${AUTH_BASE}/codex/device`;

async function requestAuth(url, init, stage) {
  let response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(20000), redirect: 'error' });
  } catch {
    throw new BridgeError('OpenAI 登入服務連線中斷或逾時，請重新開始登入。', {
      status: 502,
      code: 'codex_auth_unreachable',
      stage,
      category: 'connection',
      retryable: true,
    });
  }
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

export async function pendingCodexState(vault) {
  const p = await vault.read(PENDING_KEY);
  if (!p || p.expires <= Date.now()) return null;
  return {
    flowId: p.flowId,
    userCode: p.code,
    verificationUri: VERIFICATION_URI,
    expiresAt: p.expires,
    intervalSeconds: p.intervalSeconds,
    status: 'pending',
  };
}

export async function startCodexDevice(vault) {
  const { response, data } = await requestAuth(
    `${AUTH_BASE}/api/accounts/deviceauth/usercode`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: CLIENT_ID }),
    },
    'device-code',
  );
  if (!response.ok || !data.device_auth_id || !data.user_code) {
    throw new BridgeError(
      `OpenAI 暫時無法啟動裝置碼登入（HTTP ${response.status}）。若帳戶尚未開啟裝置碼登入，請先至 ChatGPT「設定 → 安全性」啟用後重試。`,
      { status: 502, code: 'codex_device_start_failed', stage: 'device-code', category: 'login' },
    );
  }
  const intervalSeconds = Math.min(30, Math.max(5, Number(data.interval) || 5));
  const pending = {
    flowId: randomUUID(),
    id: data.device_auth_id,
    code: data.user_code,
    expires: Date.now() + 900_000,
    intervalSeconds,
    nextPoll: Date.now() + intervalSeconds * 1000,
  };
  await vault.modify(PENDING_KEY, async () => pending);
  return {
    flowId: pending.flowId,
    userCode: pending.code,
    verificationUri: VERIFICATION_URI,
    expiresAt: pending.expires,
    intervalSeconds: pending.intervalSeconds,
    status: 'pending',
  };
}

export async function pollCodexDevice(vault, flowId) {
  const p = await vault.read(PENDING_KEY);
  if (p && p.flowId !== flowId) {
    throw new BridgeError('登入工作階段已更新，請重新整理模型設定。', {
      status: 409,
      code: 'codex_flow_stale',
      stage: 'device-poll',
    });
  }
  if (!p || p.expires <= Date.now()) {
    await vault.delete(PENDING_KEY);
    throw new BridgeError('裝置碼已過期，請重新開始登入。', {
      status: 400,
      code: 'codex_code_expired',
      stage: 'device-poll',
    });
  }
  if (Date.now() < p.nextPoll) {
    return {
      flowId: p.flowId,
      userCode: p.code,
      verificationUri: VERIFICATION_URI,
      expiresAt: p.expires,
      intervalSeconds: p.intervalSeconds,
      status: 'pending',
      waitMs: p.nextPoll - Date.now(),
    };
  }

  p.nextPoll = Date.now() + p.intervalSeconds * 1000;
  await vault.modify(PENDING_KEY, async () => p);

  const { response, data } = await requestAuth(
    `${AUTH_BASE}/api/accounts/deviceauth/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_auth_id: p.id, user_code: p.code }),
    },
    'device-poll',
  );

  const errCode = typeof data.error === 'string' ? data.error : data.error?.code;
  if (!response.ok) {
    if (errCode === 'slow_down') {
      p.intervalSeconds = Math.min(30, p.intervalSeconds + 5);
      p.nextPoll = Date.now() + p.intervalSeconds * 1000;
      await vault.modify(PENDING_KEY, async () => p);
      return {
        flowId: p.flowId,
        userCode: p.code,
        verificationUri: VERIFICATION_URI,
        expiresAt: p.expires,
        intervalSeconds: p.intervalSeconds,
        status: 'pending',
      };
    }
    // 踩坑紀錄第 7.1 節：僅針對 OpenAI Codex 裝置輪詢特定端點將 403/404 視為等待同意
    if (
      response.status === 403 ||
      response.status === 404 ||
      errCode === 'deviceauth_authorization_pending' ||
      errCode === 'authorization_pending'
    ) {
      return {
        flowId: p.flowId,
        userCode: p.code,
        verificationUri: VERIFICATION_URI,
        expiresAt: p.expires,
        intervalSeconds: p.intervalSeconds,
        status: 'pending',
      };
    }
    await vault.delete(PENDING_KEY);
    throw new BridgeError(`OpenAI 裝置碼登入未完成（HTTP ${response.status}），請重新登入。`, {
      status: 502,
      code: 'codex_device_poll_failed',
      stage: 'device-poll',
    });
  }

  if (!data.authorization_code || !data.code_verifier) {
    await vault.delete(PENDING_KEY);
    throw new BridgeError('OpenAI 登入回應不完整，請重試。', {
      status: 502,
      code: 'codex_incomplete_response',
      stage: 'device-poll',
    });
  }

  const exchanged = await requestAuth(
    `${AUTH_BASE}/oauth/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: CLIENT_ID,
        code: data.authorization_code,
        code_verifier: data.code_verifier,
        redirect_uri: `${AUTH_BASE}/deviceauth/callback`,
      }).toString(),
    },
    'token-exchange',
  );

  if (
    !exchanged.response.ok ||
    !exchanged.data.access_token ||
    !exchanged.data.refresh_token ||
    !(Number(exchanged.data.expires_in) > 0)
  ) {
    await vault.delete(PENDING_KEY);
    throw new BridgeError('OpenAI 授權交換失敗，請重新登入。', {
      status: 502,
      code: 'codex_token_exchange_failed',
      stage: 'token-exchange',
      category: 'authorization',
    });
  }

  let claims;
  try {
    claims = JSON.parse(
      Buffer.from(exchanged.data.access_token.split('.')[1], 'base64url').toString('utf8'),
    );
  } catch {
    await vault.delete(PENDING_KEY);
    throw new BridgeError('OpenAI 回傳的帳戶資訊格式不完整，請重新授權。', {
      status: 502,
      code: 'codex_claims_invalid',
      stage: 'token-exchange',
    });
  }

  const accountId = claims?.['https://api.openai.com/auth']?.chatgpt_account_id;
  if (!accountId) {
    await vault.delete(PENDING_KEY);
    throw new BridgeError('OpenAI 回應缺少 Codex 帳戶識別資訊，請確認訂閱資格後重新授權。', {
      status: 502,
      code: 'codex_missing_account_id',
      stage: 'token-exchange',
    });
  }

  await vault.modify('openai-codex', async () => ({
    type: 'oauth',
    access: exchanged.data.access_token,
    refresh: exchanged.data.refresh_token,
    expires: Date.now() + exchanged.data.expires_in * 1000,
    accountId,
  }));
  await vault.delete(PENDING_KEY);
  return { status: 'connected' };
}

export async function cancelCodexDevice(vault, flowId) {
  const p = await vault.read(PENDING_KEY);
  if (!flowId || p?.flowId === flowId) {
    await vault.delete(PENDING_KEY);
  }
  return { cancelled: true };
}
