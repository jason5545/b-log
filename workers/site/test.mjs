import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { unstable_dev } from 'wrangler';
import { createSidebars } from '../../scripts/site-sidebars.js';

const live = process.argv.includes('--live');
const read = path => fs.readFileSync(path);
const etagFor = html => `W/"${createHash('sha256').update(html).digest('hex').slice(0, 24)}"`;
const { categoryMapping } = JSON.parse(read('config/categories.json'));
const posts = JSON.parse(read('data/posts.json'));
const routes = new Set(posts.map(post => `/${categoryMapping[post.category]}/${post.slug}/`));
const revision = read('dist/site/_headers').toString().match(/X-Site-Revision: (\w+)/)[1];

// 用真實文章改一個側欄標題，確認正文檔可以沿用、快取驗證碼會變。
const first = routes.values().next().value;
const article = read('.' + first + 'index.html');
const changed = Buffer.from(article.toString().replace(
  /(<ol id="latest-sidebar"[^>]*>)/, '$1<li>測試新文</li>'));
const before = createSidebars();
const after = createSidebars();
assert.ok(before.extract(first, article).equals(after.extract(first, changed)));
assert.notEqual(JSON.parse(before.serialize()).pages[first].digest, JSON.parse(after.serialize()).pages[first].digest);
assert.throws(() => createSidebars().extract(first, Buffer.from('')), /related-list/);
assert.throws(() => createSidebars().extract(first, Buffer.concat([article, article])), /related-list/);

const dev = live ? null : await unstable_dev('dist/worker/index.mjs', {
  config: 'dist/worker/wrangler.json', local: true, ip: '127.0.0.1', port: 0, inspectorPort: 0,
  persist: false, logLevel: 'error',
  experimental: { disableExperimentalWarning: true, disableDevRegistry: true, watch: false },
});
const origin = live ? 'https://b-log.to' : 'http://127.0.0.1:' + dev.port;

async function request(route, init) {
  const response = await fetch(origin + route, {
    redirect: 'manual', signal: AbortSignal.timeout(15000), ...init,
  });
  const body = Buffer.from(await response.arrayBuffer());
  return { status: response.status, headers: response.headers, body };
}

async function checkPage(route) {
  const full = read('.' + route + 'index.html');
  const asset = read('dist/site' + route + 'index.html');
  const { status, headers, body } = await request(route);
  assert.equal(status, 200, route);
  assert.equal(headers.get('x-site-revision'), revision, route);
  assert.ok(body.equals(full), `完整 HTML 不符：${route}`);
  if (routes.has(route)) {
    assert.equal(headers.get('x-site-sidebar'), 'worker', route);
    // 公開站的 CDN 可能省略 HTML 的 ETag。仍逐篇核對完整內容，並另送條件式請求。
    if (!live || headers.has('etag')) assert.equal(headers.get('etag'), etagFor(full), route);
    assert.equal(asset.toString().match(/data-sidebar><\/ol>/g)?.length, 2, route);
    assert.ok(!asset.includes('class="side-list" data-prerendered="true"'), route);
  } else {
    assert.ok(asset.equals(full), `舊分類轉址頁不應拆分：${route}`);
    assert.equal(headers.get('x-site-sidebar'), null, route);
  }
}

try {
  const all = Object.values(categoryMapping).filter(category => fs.existsSync(category)).flatMap(category =>
    fs.readdirSync(category).filter(slug => fs.existsSync(`${category}/${slug}/index.html`))
      .map(slug => `/${category}/${slug}/`));
  assert.ok([...routes].every(route => all.includes(route)));
  for (let i = 0; i < all.length; i += 8) {
    await Promise.all(all.slice(i, i + 8).map(checkPage));
  }
  console.log(`逐位元組比對通過：${routes.size} 篇文章、${all.length - routes.size} 個轉址頁。`);

  for (const url of ['/', '/about.html', '/post.html', '/feed.json', '/data/posts.json', '/assets/main.min.js']) {
    const res = await request(url);
    assert.equal(res.status, 200, url);
    assert.equal(res.headers.get('x-site-sidebar'), null, url);
    assert.ok(res.body.equals(read(url === '/' ? 'index.html' : '.' + url)), url);
  }
  const query = await request(first + '?from=sidebar', { headers: { 'sec-fetch-mode': 'navigate' } });
  assert.ok(query.body.equals(article));
  const head = await request(first, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.body.length, 0);
  const etag = etagFor(article);
  for (const res of [head, query]) {
    if (!live || res.headers.has('etag')) assert.equal(res.headers.get('etag'), etag);
    assert.equal(res.headers.get('x-site-sidebar'), 'worker');
  }
  const match = await request(first, { headers: { 'if-none-match': etag } });
  assert.equal(match.status, 304);
  assert.equal(match.body.length, 0);
  const stale = await request(first, { headers: { 'if-none-match': '"old"', range: 'bytes=0-50' } });
  assert.ok(stale.body.equals(article));
  for (const url of [first.slice(0, -1), first + 'index.html']) {
    const res = await request(url);
    assert.ok([301, 302, 307, 308].includes(res.status), url);
    assert.equal(new URL(res.headers.get('location'), origin).pathname, first);
  }
  for (const url of ['/sidebars.json', '/worker/sidebars.json', first + 'missing/']) {
    assert.equal((await request(url)).status, 404, url);
  }
  console.log('靜態檔、查詢參數、HEAD、快取、新舊網址與 404 檢查通過。');
} finally {
  await dev?.stop();
}
