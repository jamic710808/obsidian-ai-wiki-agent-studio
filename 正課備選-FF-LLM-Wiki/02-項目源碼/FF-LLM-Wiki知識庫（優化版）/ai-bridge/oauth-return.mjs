import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

/**
 * 規範化授權完成後的返回網址，僅允許回導至設定頁面，絕不在網址夾帶任何 Token 或授權碼。
 */
export function normalizeReturnUrl(value, allowedOrigins, providerId) {
  const fallback = 'http://127.0.0.1:8765/settings';
  let url;
  try {
    url = new URL(value || fallback);
  } catch {
    url = new URL(fallback);
  }
  const isLoopback = LOOPBACK_HOSTS.has(url.hostname);
  const originAllowed =
    allowedOrigins.has(url.origin) ||
    (isLoopback && ['http:', 'https:'].includes(url.protocol));
  if (!originAllowed || url.username || url.password || !['http:', 'https:'].includes(url.protocol)) {
    throw new Error('返回網址不在允許的服務網域範圍內。');
  }
  const params = new URLSearchParams();
  params.set('aiProvider', providerId);
  params.set('aiAuthorized', '1');
  return `${url.origin}/settings?${params.toString()}`;
}

function completionPage(sessionId, nonce) {
  return `<!doctype html>
<html lang="zh-TW">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>正在完成帳號授權</title>
  <style nonce="${nonce}">
    body { font-family: system-ui, "Microsoft JhengHei", sans-serif; background: #0b0e13; color: #f5f7fa; margin: 0; padding: 24px; min-height: 90vh; display: grid; place-items: center; }
    main { max-width: 520px; padding: 32px; border: 1px solid rgba(255,255,255,0.14); border-radius: 16px; background: #151922; }
    h1 { font-size: 22px; margin: 0 0 12px; }
    p { line-height: 1.75; color: #a7afbc; }
    a { color: #3f9cff; text-decoration: none; font-weight: 500; }
    a[hidden] { display: none; }
  </style>
</head>
<body>
  <main>
    <h1 id="title">已收到授權回呼</h1>
    <p id="message" role="status">正在取得並加密儲存權杖，完成後將自動返回模型設定。</p>
    <a id="return" hidden>返回 FF - LLM Wiki知識庫 設定</a>
  </main>
  <script nonce="${nonce}">
    const flow = ${JSON.stringify(sessionId)};
    history.replaceState(null, '', '/auth/callback');
    async function check() {
      try {
        const res = await fetch('/auth/return-status?flow=' + encodeURIComponent(flow), { cache: 'no-store' });
        if (!res.ok) throw new Error();
        const result = await res.json();
        if (result.status === 'complete') {
          document.title = '授權完成';
          document.getElementById('title').textContent = '帳號授權與權杖儲存完成';
          document.getElementById('message').textContent = '正在返回模型設定頁…';
          const link = document.getElementById('return');
          link.href = result.returnUrl;
          link.hidden = false;
          location.replace(result.returnUrl);
          return;
        }
        if (['error', 'cancelled'].includes(result.status)) {
          document.getElementById('title').textContent = '尚未完成帳號授權';
          document.getElementById('message').textContent = result.error || '授權已取消，請返回設定頁重試。';
          const link = document.getElementById('return');
          link.href = result.returnUrl;
          link.hidden = false;
          return;
        }
        setTimeout(check, 900);
      } catch {
        document.getElementById('message').textContent = '回呼連線已中斷，請切回原本的設定分頁查看授權狀態。';
      }
    }
    check();
  </script>
</body>
</html>`;
}

/**
 * 僅管理本機 1455 loopback 回呼呈現，實際 PKCE/state 校驗與 Token 交換仍由 pi-ai 執行。
 */
export async function createCallbackRelay(session, receiveCallback) {
  let expected;
  let received = false;
  const nonce = randomBytes(18).toString('base64url');
  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const host = req.headers.host || '';
    let url;
    try {
      const base = new URL('http://' + host);
      if (!LOOPBACK_HOSTS.has(base.hostname) || base.port !== '1455') throw new Error();
      url = new URL(req.url, base);
    } catch {
      res.writeHead(400);
      res.end('Invalid callback host');
      return;
    }
    if (req.method !== 'GET') {
      res.writeHead(405);
      res.end();
      return;
    }
    if (url.pathname === '/auth/return-status' && url.searchParams.get('flow') === session.id) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      let returnUrl = session.returnUrl;
      if (session.status !== 'complete') {
        const retry = new URL(returnUrl);
        retry.searchParams.delete('aiAuthorized');
        returnUrl = retry.toString();
      }
      res.end(
        JSON.stringify({
          status: session.status,
          phase: session.phase,
          error: session.error,
          returnUrl,
        }),
      );
      return;
    }
    if (
      url.pathname !== '/auth/callback' ||
      !expected ||
      url.searchParams.get('state') !== expected.state
    ) {
      res.writeHead(400);
      res.end('Invalid OAuth callback state');
      return;
    }
    if (!received) {
      if (session.status !== 'pending') {
        res.writeHead(410);
        res.end('Login session has ended');
        return;
      }
      const code = url.searchParams.get('code');
      if (
        url.searchParams.get('error') ||
        !code ||
        code.length > 8192 ||
        (session.providerId === 'openai' && !url.searchParams.get('client_id'))
      ) {
        res.writeHead(400);
        res.end('Authorization was not completed. Return to settings.');
        return;
      }
      received = true;
      const callback = new URL(expected.redirectUri);
      callback.search = url.search;
      receiveCallback(callback.toString());
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'`,
    );
    res.end(completionPage(session.id, nonce));
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(1455, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve();
    });
  });
  server.on('error', () => {});

  return {
    observe(event) {
      if (event.type !== 'auth_url') return;
      try {
        const auth = new URL(event.url);
        const redirectUri = auth.searchParams.get('redirect_uri');
        const redirect = new URL(redirectUri);
        const state = auth.searchParams.get('state');
        if (
          auth.protocol === 'https:' &&
          auth.hostname === 'auth.openai.com' &&
          LOOPBACK_HOSTS.has(redirect.hostname) &&
          redirect.port === '1455' &&
          redirect.pathname === '/auth/callback' &&
          state
        ) {
          expected = { state, redirectUri };
        }
      } catch {
        /* 裝置授權無本機回呼 */
      }
    },
    close() {
      server.closeAllConnections?.();
      return new Promise((resolve) => server.close(() => resolve()));
    },
  };
}
