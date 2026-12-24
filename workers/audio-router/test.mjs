// 本機測試：兩台假伺服器扮演 20i 與 GitHub，Worker 跑在 wrangler dev（workerd）裡
// 用法：node workers/audio-router/test.mjs
import http from 'node:http';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
const file = randomBytes(3_000_000);
const log = { p: [], g: [] };

function serveFile(req, res, extra = {}) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  const type = req.url.startsWith('/content/video/') ? 'video/mp4' : 'audio/mp4';
  const h = { 'content-type': type, 'accept-ranges': 'bytes', ...extra };
  if (m && +m[1] >= file.length) return res.writeHead(416, { 'content-range': `bytes */${file.length}` }).end();
  const start = m ? +m[1] : 0;
  const end = m && m[2] ? Math.min(+m[2], file.length - 1) : file.length - 1;
  const body = file.subarray(start, end + 1);
  if (m) h['content-range'] = `bytes ${start}-${end}/${file.length}`;
  res.writeHead(m ? 206 : 200, { ...h, 'content-length': body.length });
  res.end(req.method === 'HEAD' ? undefined : body);
}
const listen = (fn) => new Promise((ok) => { const s = http.createServer(fn).listen(0, '127.0.0.1', () => ok(s)); });

const primary = await listen((req, res) => {
  log.p.push({ method: req.method, url: req.url, headers: req.headers });
  const name = req.url.split('/').pop();
  if (name.startsWith('hang')) return;
  if (name.startsWith('err')) return res.writeHead(503).end('down');
  if (name.startsWith('reset')) return req.socket.destroy();
  if (name.startsWith('missing') || name.startsWith('nowhere')) return res.writeHead(404, { 'content-type': 'text/html' }).end('no');
  if (name.startsWith('html')) return res.writeHead(200, { 'content-type': 'text/html' }).end('<h1>parked</h1>');
  if (name.startsWith('wrong-type')) return serveFile(req, res, { 'content-type': 'audio/mp4' });
  if (name.startsWith('redir')) return res.writeHead(301, { location: 'https://example.com/' }).end();
  if (name.startsWith('slow')) {
    res.writeHead(200, { 'content-type': 'audio/mp4', 'content-length': file.length, 'x-provided-by': 'StackCDN' });
    res.write(file.subarray(0, 1000));
    return setTimeout(() => res.end(file.subarray(1000)), 5500);
  }
  serveFile(req, res, { 'x-provided-by': 'StackCDN', etag: '"from-20i"' });
});
const github = await listen((req, res) => {
  log.g.push({ method: req.method, url: req.url, headers: req.headers });
  if (req.url.includes('nowhere')) return res.writeHead(404, { 'content-type': 'text/html' }).end('no');
  serveFile(req, res, { etag: '"from-github"' });
});

const workers = [];
// 每個 Wrangler 執行個體各用一份本機狀態，避免同時開啟同一個 SQLite 資料庫。
const stateDir = mkdtempSync(path.join(tmpdir(), 'b-log-audio-test-'));
async function startWorker(port) {
  const w = spawn('wrangler', ['dev', '--port', String(port), '--inspector-port', '0', '--show-interactive-dev-session=false',
    '--persist-to', path.join(stateDir, String(port)),
    '--var', `PRIMARY_ORIGIN:http://127.0.0.1:${primary.address().port}`, '--var', 'PRIMARY_RESOLVE_OVERRIDE:',
    '--var', `FALLBACK_ORIGIN:http://127.0.0.1:${github.address().port}`], { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  workers.push(w);
  let out = '';
  w.stdout.on('data', (d) => { out += d; }); w.stderr.on('data', (d) => { out += d; });
  for (let i = 0; i < 100; i++) {
    try { await fetch(`http://127.0.0.1:${port}/`); return `http://127.0.0.1:${port}/content/audio/`; } catch { await new Promise((r) => setTimeout(r, 200)); }
  }
  throw new Error('wrangler dev 沒起來：\n' + out);
}
const stop = async () => {
  await Promise.all(workers.map((w) => new Promise((resolve) => {
    if (!w.pid || w.exitCode !== null || w.signalCode !== null) return resolve();
    w.once('close', resolve);
    try { process.kill(-w.pid); } catch { resolve(); }
  })));
  primary.closeAllConnections(); github.closeAllConnections(); primary.close(); github.close();
  rmSync(stateDir, { recursive: true, force: true, maxRetries: 3 });
};

let failed = 0;
function check(name, cond, detail = '') { if (!cond) failed++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  → ' + detail}`); }
async function get(url, init) {
  const t = Date.now();
  const r = await fetch(url, { redirect: 'manual', ...init });
  const ttfb = Date.now() - t;
  const body = Buffer.from(await r.arrayBuffer());
  const originHeader = new URL(url).pathname.startsWith('/content/video/') ? 'x-video-origin' : 'x-audio-origin';
  return { r, body, ttfb, ms: Date.now() - t, from: r.headers.get(originHeader), h: (n) => r.headers.get(n) };
}

try {
  // 故障會讓 Worker 暫時跳過 20i，所以每種連線故障各用一個 Worker，同時跑
  const base = 9200 + Math.floor(Math.random() * 500) * 4;
  const [a, b, c, d] = await Promise.all([0, 1, 2, 3].map((i) => startWorker(base + i)));

  let x = await get(a + 'ok.m4a');
  check('平常走 20i，內容完全相同', x.r.status === 200 && x.from === '20i' && x.body.equals(file), `${x.r.status} ${x.from}`);
  check('帶 content-length', x.h('content-length') === String(file.length), x.h('content-length'));
  check('不帶兩邊不同的 ETag', x.h('etag') === null);
  x = await get(a + 'ok.m4a', { headers: { range: 'bytes=1000-1999', 'if-range': '"from-github"', cookie: 'a=1' } });
  check('Range 回 206，內容正確', x.r.status === 206 && x.h('content-range') === `bytes 1000-1999/${file.length}` && x.body.equals(file.subarray(1000, 2000)), `${x.r.status} ${x.h('content-range')}`);
  const sent = log.p.at(-1).headers;
  check('If-Range 和 cookie 不外送', !sent['if-range'] && !sent.cookie, JSON.stringify(sent));
  x = await get(a + 'ok.m4a', { headers: { range: 'bytes=2999000-' } });
  check('開放式 Range（拖到尾端）', x.r.status === 206 && x.body.equals(file.subarray(2999000)), String(x.r.status));
  x = await get(a + 'ok.m4a', { headers: { range: 'bytes=99999999-' } });
  check('超出範圍回 416', x.r.status === 416 && x.from !== 'github', `${x.r.status} ${x.from}`);
  x = await get(a + 'ok.m4a', { method: 'HEAD' });
  check('HEAD 有長度、沒有內容', x.r.status === 200 && x.h('content-length') === String(file.length) && x.body.length === 0 && log.p.at(-1).method === 'HEAD', `${x.r.status} ${x.h('content-length')}`);
  const zh = encodeURIComponent('霸佔輪椅席當收藏？「測試」.m4a');
  x = await get(a + zh + '?v=1');
  check('中文檔名原樣傳到來源', x.from === '20i' && log.p.at(-1).url === '/content/audio/' + zh, log.p.at(-1).url);
  for (const [n, t] of [['missing', '20i 回 404'], ['html', '20i 回 200 但是 HTML'], ['redir', '20i 回轉址']]) {
    x = await get(a + n + '.m4a');
    check(`${t} → 改拿 GitHub`, x.r.status === 200 && x.from === 'github' && x.body.equals(file), `${x.r.status} ${x.from}`);
  }
  x = await get(a + 'missing.m4a', { headers: { range: 'bytes=5-9' } });
  check('改拿 GitHub 時 Range 照樣有效', x.r.status === 206 && x.from === 'github' && x.body.equals(file.subarray(5, 10)), String(x.r.status));
  x = await get(a + 'nowhere.m4a');
  check('兩邊都沒有 → 404 且不快取', x.r.status === 404 && x.h('cache-control') === 'no-store', `${x.r.status} ${x.h('cache-control')}`);
  x = await get(a + 'ok.m4a');
  check('404 不會讓後面的請求跳過 20i', x.from === '20i', x.from);
  x = await get(a + 'ok.m4a', { method: 'POST' });
  check('POST 回 405', x.r.status === 405, String(x.r.status));
  x = await get(a.replace('content/audio/', 'index.html'));
  check('其他路徑不處理', x.r.status === 404 && !x.from, String(x.r.status));

  const video = a.replace('/audio/', '/video/2026/');
  x = await get(video + 'ok.mp4?test=1');
  check('影片走 20i，路徑不變，內容相同', x.from === '20i' && x.r.status === 200 && x.body.equals(file) &&
    x.h('content-type') === 'video/mp4' && !x.h('x-audio-origin') && log.p.at(-1).url === '/content/video/2026/ok.mp4');
  x = await get(video + 'ok.mp4', { method: 'HEAD' });
  check('影片 HEAD 與長度正確', x.from === '20i' && x.h('content-length') === String(file.length) && !x.body.length);
  x = await get(video + 'ok.mp4', { headers: { range: 'bytes=512-2047' } });
  check('影片拖拉回 206 和正確片段', x.from === '20i' && x.r.status === 206 && x.h('accept-ranges') === 'bytes' &&
    x.h('content-range') === `bytes 512-2047/${file.length}` && x.body.equals(file.subarray(512, 2048)));
  x = await get(video + 'ok.mp4', { headers: { range: 'bytes=99999999-' } });
  check('影片超出範圍回 416', x.r.status === 416 && x.h('content-range') === `bytes */${file.length}` && x.from !== 'github');
  for (const name of ['missing', 'wrong-type', 'html', 'redir']) {
    x = await get(video + name + '.mp4', { headers: { range: 'bytes=7-19' } });
    check(`影片 ${name} 改拿 GitHub 的正確片段`, x.from === 'github' && x.r.status === 206 &&
      x.h('content-type') === 'video/mp4' && x.body.equals(file.subarray(7, 20)));
  }
  x = await get(video + 'nowhere.mp4');
  check('兩邊都沒有影片時不快取 404', x.from === 'github' && x.r.status === 404 && x.h('cache-control') === 'no-store');
  x = await get(video + 'ok.mp4', { method: 'POST' });
  check('影片拒絕 POST', x.r.status === 405);
  x = await get(video.replace('/video/', '/videos/') + 'ok.mp4');
  check('不攔相似的路徑', x.r.status === 404 && !x.from);

  await Promise.all([
    (async () => { const s = await get(a + 'slow.m4a'); check('傳很久的檔案不會被逾時切斷', s.from === '20i' && s.body.equals(file) && s.ms > 5000, `${s.from} ${s.ms}ms`); })(),
    (async () => {
      const s = await get(b + 'hang.m4a');
      check('20i 沒反應 → 約 4 秒後改拿 GitHub', s.from === 'github' && s.body.equals(file) && s.ttfb > 3500 && s.ttfb < 5500, `${s.from} ${s.ttfb}ms`);
      const n = await get(b + 'hang2.m4a', { headers: { range: 'bytes=0-9' } });
      check('接著拖拉不用再等逾時', n.from === 'github' && n.ttfb < 1000, `${n.from} ${n.ttfb}ms`);
    })(),
    (async () => { const s = await get(c + 'err.m4a'); check('20i 回 503 → 改拿 GitHub', s.r.status === 200 && s.from === 'github' && s.body.equals(file), `${s.r.status} ${s.from}`); })(),
    (async () => { const s = await get(d + 'reset.m4a'); check('20i 斷線 → 改拿 GitHub', s.r.status === 200 && s.from === 'github' && s.body.equals(file), `${s.r.status} ${s.from}`); })(),
  ]);
  const down = new Promise((r) => { github.closeAllConnections(); github.close(r); });
  await down;
  x = await get(c + 'err.m4a');
  check('兩邊都掛 → 502', x.r.status === 502, String(x.r.status));
} finally { await stop(); }
console.log(failed ? `\n${failed} 項失敗` : '\n全部通過');
process.exit(failed ? 1 : 0);
