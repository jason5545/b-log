// b-log.to 的音訊和影片先向 20i 拿，拿不到就改向 GitHub Pages 拿。
// 只轉送串流，不存內容；網址一直是 b-log.to，不轉址。

const MEDIA_PATH = /^\/content\/(audio|video)\//;
const HEADER_TIMEOUT_MS = 4000; // 只限制等回應標頭的時間，開始傳檔後不限
const COOLDOWN_MS = 30000; // 20i 連不上時先跳過它，免得每次拖拉進度都重等一次逾時
const PASS_HEADERS = ['content-type', 'content-length', 'content-range', 'accept-ranges'];

let skipPrimaryUntil = 0;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const kind = MEDIA_PATH.exec(url.pathname)?.[1];
    if (!kind) return new Response('Not found', { status: 404 });
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }

    if (Date.now() >= skipPrimaryUntil) {
      const res = await fetchPrimary(request, url, env, kind);
      if (res) return reply(res, kind, res.headers.has('x-provided-by') ? '20i' : 'primary');
    }

    try {
      const res = await fetch(env.FALLBACK_ORIGIN + url.pathname, originInit(request));
      return reply(res, kind, 'github');
    } catch (error) {
      console.error('GitHub 也拿不到', url.pathname, String(error));
      return new Response('Bad gateway', { status: 502, headers: { 'cache-control': 'no-store' } });
    }
  },
};

async function fetchPrimary(request, url, env, kind) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), HEADER_TIMEOUT_MS);
  try {
    const init = originInit(request);
    init.signal = abort.signal;
    init.redirect = 'manual';
    if (env.PRIMARY_RESOLVE_OVERRIDE) init.cf = { resolveOverride: env.PRIMARY_RESOLVE_OVERRIDE };
    const res = await fetch(env.PRIMARY_ORIGIN + url.pathname, init);
    if (isMedia(res, kind)) return res;

    console.warn('20i 回應不能用，改走 GitHub', res.status, res.headers.get('content-type'), url.pathname);
    if (res.status >= 500) skipPrimaryUntil = Date.now() + COOLDOWN_MS;
    await res.body?.cancel();
  } catch (error) {
    console.warn('20i 連不上，改走 GitHub', url.pathname, String(error));
    skipPrimaryUntil = Date.now() + COOLDOWN_MS;
  } finally {
    clearTimeout(timer);
  }
  return null;
}

// 20i 不認得網域時會回 200 加一頁 HTML，所以狀態碼和類型都要看
function isMedia(res, kind) {
  if (res.status === 416) return true;
  const type = res.headers.get('content-type')?.toLowerCase();
  return (res.status === 200 || res.status === 206) && type?.startsWith(kind + '/');
}

// 兩邊的 ETag 不同，條件式標頭帶過去會讓中途換來源的播放出錯，所以只帶 Range
function originInit(request) {
  const headers = new Headers({ 'accept-encoding': 'identity' });
  const range = request.headers.get('range');
  if (range) headers.set('range', range);
  return { method: request.method, headers, cache: 'no-store' };
}

function reply(res, kind, origin) {
  const headers = new Headers({ [`x-${kind}-origin`]: origin });
  for (const name of PASS_HEADERS) {
    const value = res.headers.get(name);
    if (value) headers.set(name, value);
  }
  const ok = res.status === 200 || res.status === 206;
  headers.set('cache-control', ok ? 'public, max-age=86400' : 'no-store');
  return new Response(res.body, { status: res.status, headers });
}
