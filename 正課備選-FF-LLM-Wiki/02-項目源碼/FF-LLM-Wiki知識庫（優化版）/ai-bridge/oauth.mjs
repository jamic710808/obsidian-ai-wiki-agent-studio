import { randomUUID } from 'node:crypto';
import { BridgeError } from './diagnostics.mjs';
import { createCallbackRelay, normalizeReturnUrl } from './oauth-return.mjs';

function loginFailure(error) {
  const message = String(error?.message || '');
  if (/token request failed \((401|403)\)|invalid_grant|unauthorized/i.test(message)) {
    return '供應商未完成權杖交換，請返回設定頁重新授權並確認帳號訂閱權限。';
  }
  if (/scope|grant did not include|token response/i.test(message)) {
    return '供應商回傳的權杖或授權範圍未符合接入要求，請重新授權。';
  }
  if (/fetch|network|connect|timeout/i.test(message)) {
    return '已嘗試授權，但連線供應商或取得權杖失敗，請確認網路後重試。';
  }
  return '授權尚未完成或無法儲存權杖，請返回設定頁重新登入。';
}

export class LoginManager {
  constructor(models, deviceId, allowedOrigins = new Set(['http://127.0.0.1:8765'])) {
    this.models = models;
    this.deviceId = deviceId;
    this.allowedOrigins = allowedOrigins;
    this.sessions = new Map();
  }

  start(providerId, returnUrl) {
    if (!this.models.getProvider(providerId)?.auth?.oauth) {
      throw new BridgeError('此供應商不支援帳號登入。', { status: 400, code: 'oauth_unsupported' });
    }
    const destination = normalizeReturnUrl(returnUrl, this.allowedOrigins, providerId);
    for (const item of this.sessions.values()) {
      if (item.status === 'pending') this.cancel(item.id);
    }
    for (const [id, item] of this.sessions) {
      if (Date.now() - item.created > 900_000) this.sessions.delete(id);
    }

    const session = {
      id: randomUUID(),
      providerId,
      status: 'pending',
      phase: 'authorizing',
      returnUrl: destination,
      events: [],
      controller: new AbortController(),
      created: Date.now(),
    };
    this.sessions.set(session.id, session);

    const timer = setTimeout(() => {
      if (session.status === 'pending') {
        session.status = 'error';
        session.error = '登入逾時，請重新開始。';
        session.controller.abort();
      }
    }, 600_000);
    timer.unref();

    const previousRelays = [...this.sessions.values()]
      .filter((s) => s !== session)
      .map((s) => s.callbackRelay?.close());

    void (async () => {
      await Promise.all(previousRelays);
      if (session.controller.signal.aborted) return;

      if (['openai', 'openai-codex'].includes(providerId)) {
        try {
          session.callbackRelay = await createCallbackRelay(session, (value) => {
            session.phase = 'exchanging';
            if (session.prompt?.type === 'manual_code' && session.answer) {
              session.answer(value);
            } else {
              session.pendingCallback = value;
            }
          });
        } catch {
          session.callbackRelay = undefined;
        }
      }

      if (session.controller.signal.aborted) {
        await session.callbackRelay?.close();
        return;
      }

      return this.models.login(
        providerId,
        'oauth',
        {
          signal: session.controller.signal,
          notify: (event) => {
            session.callbackRelay?.observe(event);
            if (
              session.callbackRelay &&
              event.type === 'info' &&
              /Could not listen.*EADDRINUSE/.test(event.message)
            ) {
              return;
            }
            if (event.type === 'progress' && /Exchanging|token/i.test(event.message)) {
              session.phase = 'exchanging';
            }
            session.events = [...session.events.slice(-15), event];
          },
          prompt: (prompt) =>
            new Promise((resolve, reject) => {
              const id = randomUUID();
              const { signal, ...safe } = prompt;
              session.prompt = { ...safe, id };
              const cleanup = () => {
                signal?.removeEventListener('abort', abort);
                session.controller.signal.removeEventListener('abort', abort);
                if (session.prompt?.id === id) {
                  session.prompt = undefined;
                  session.answer = undefined;
                }
              };
              const abort = () => {
                cleanup();
                reject(new Error('登入已取消'));
              };
              session.answer = (value) => {
                cleanup();
                resolve(value);
              };
              signal?.addEventListener('abort', abort, { once: true });
              session.controller.signal.addEventListener('abort', abort, { once: true });
              if (signal?.aborted || session.controller.signal.aborted) {
                abort();
              } else if (prompt.type === 'manual_code' && session.pendingCallback) {
                const value = session.pendingCallback;
                session.pendingCallback = undefined;
                session.answer(value);
              }
            }),
        },
        { getDeviceId: () => this.deviceId },
      );
    })()
      .then(() => {
        if (session.status !== 'pending' || session.controller.signal.aborted) return;
        session.status = 'complete';
        session.phase = 'saved';
        session.prompt = undefined;
        session.events = [];
      })
      .catch((error) => {
        if (session.status === 'pending') {
          session.status = 'error';
          session.error = loginFailure(error);
        }
        session.prompt = undefined;
        session.events = [];
      })
      .finally(() => {
        clearTimeout(timer);
        session.pendingCallback = undefined;
        if (session.callbackRelay) {
          const cleanup = setTimeout(() => {
            void session.callbackRelay.close();
          }, 60_000);
          cleanup.unref();
        }
      });

    return session.id;
  }

  get(id) {
    const session = this.sessions.get(id);
    if (!session) {
      throw new BridgeError('登入工作階段已結束。', { status: 404, code: 'oauth_session_missing' });
    }
    return {
      id: session.id,
      providerId: session.providerId,
      status: session.status,
      phase: session.phase,
      events: session.events,
      prompt: session.prompt,
      error: session.error,
    };
  }

  reply(id, promptId, value) {
    const session = this.sessions.get(id);
    if (!session?.answer || session.prompt?.id !== promptId || session.status !== 'pending') {
      throw new BridgeError('授權步驟已更新，請重新檢視登入畫面。', {
        status: 409,
        code: 'oauth_prompt_stale',
      });
    }
    session.answer(value);
  }

  cancel(id) {
    const session = this.sessions.get(id);
    if (session?.status === 'pending') {
      session.status = 'cancelled';
      session.controller.abort();
      session.events = [];
      session.prompt = undefined;
      session.pendingCallback = undefined;
    }
  }

  shutdown() {
    for (const [id, session] of this.sessions) {
      this.cancel(id);
      void session.callbackRelay?.close();
    }
  }
}
