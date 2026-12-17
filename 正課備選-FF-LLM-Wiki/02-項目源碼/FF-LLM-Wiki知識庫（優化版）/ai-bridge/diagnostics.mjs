import { randomUUID } from 'node:crypto';

/**
 * 分層診斷分類工具。
 * 僅記錄 requestId、階段、供應商與受控錯誤類別，嚴禁記錄 Token、Cookie、金鑰或對話原文。
 */
export class BridgeError extends Error {
  constructor(message, { status = 400, code = 'ai_error', stage = 'request', category = 'validation', retryable = false } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.stage = stage;
    this.category = category;
    this.retryable = retryable;
    this.publicMessage = true;
  }
}

export function classifyError(error, defaultStage = 'request') {
  if (error instanceof BridgeError) {
    return {
      status: error.status,
      code: error.code,
      stage: error.stage,
      category: error.category,
      retryable: error.retryable,
      message: error.message,
    };
  }

  const raw = String(error?.message || '');
  const stage = ['device-code', 'device-poll', 'token-exchange', 'model-auth', 'model-stream'].includes(error?.stage)
    ? error.stage
    : defaultStage;

  // 踩坑紀錄第 4、9 節：精確辨識動態 OAuth 模組載入缺檔，避免誤判為權杖失敗
  if (error?.code === 'ERR_MODULE_NOT_FOUND' || /Cannot find module|Failed to load OAuth/i.test(raw)) {
    return {
      status: 502,
      code: 'oauth_module_missing',
      stage: 'model-auth',
      category: 'deployment-module',
      retryable: false,
      message: 'AI 授權模組尚未正確載入，請確認後端 pi-ai 相依套件完整。',
    };
  }

  if (/abort|timeout|timed out|逾時/i.test(raw)) {
    return {
      status: 504,
      code: 'ai_timeout',
      stage,
      category: 'connection',
      retryable: true,
      message: '模型服務連線逾時，請稍後重試。',
    };
  }

  if (/429|rate.?limit|quota|credit|billing|insufficient_quota/i.test(raw)) {
    return {
      status: 429,
      code: 'ai_quota_exceeded',
      stage,
      category: 'quota',
      retryable: true,
      message: '模型服務額度不足或觸發速率限制，請確認帳戶額度後重試。',
    };
  }

  if (/invalid_grant|revoked|expired|401|unauthorized|憑據|金鑰|授權/i.test(raw)) {
    return {
      status: 401,
      code: 'ai_auth_failed',
      stage: stage === 'request' ? 'authorization' : stage,
      category: 'authorization',
      retryable: false,
      message: '模型授權已失效或金鑰不正確，請重新輸入金鑰或重新登入訂閱帳號。',
    };
  }

  if (/403|forbidden|permission|not.?allowed|model_not_found|does not exist/i.test(raw)) {
    return {
      status: 403,
      code: 'ai_permission_denied',
      stage,
      category: 'permission',
      retryable: false,
      message: '目前帳號或金鑰沒有所選模型的存取權限，請確認帳戶方案或切換其他模型。',
    };
  }

  if (/fetch|ECONNREFUSED|ENOTFOUND|network|socket|connect/i.test(raw)) {
    return {
      status: 502,
      code: 'ai_unreachable',
      stage,
      category: 'connection',
      retryable: true,
      message: '無法連線至模型服務端點，請檢查網路或服務網址。',
    };
  }

  return {
    status: error?.status && error.status >= 400 ? error.status : 502,
    code: 'ai_upstream_error',
    stage,
    category: 'upstream',
    retryable: true,
    message: error?.publicMessage ? raw : '模型服務未能完成回應，請確認模型設定或稍後重試。',
  };
}

export function createRequestId() {
  return randomUUID();
}

export function logSafeDiagnostic(info) {
  // 嚴格只輸出非敏感診斷欄位
  const record = {
    tag: 'ff-llm-wiki-ai',
    requestId: info.requestId,
    action: info.action,
    stage: info.stage,
    category: info.category,
    provider: info.provider || 'unknown',
    model: info.model || 'unknown',
    code: info.code,
  };
  console.error(JSON.stringify(record));
}
