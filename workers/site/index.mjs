// 打包時產生並和程式一起上傳，同一個 Worker 版本只讀自己的側欄。
import { pages, lists } from './sidebars.json';

function replaceList(index) {
  return { element(el) { el.replace(lists[index], { html: true }); } };
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    let route;
    try {
      route = decodeURIComponent(pathname).replace(/\/{2,}/g, '/').replace(/\/index\.html$/, '/');
    } catch {
      return env.ASSETS.fetch(request);
    }
    const page = pages[route];
    if (!page || !['GET', 'HEAD'].includes(request.method)) return env.ASSETS.fetch(request);

    // 原始檔不含側欄。不能讓它的條件式回應、位元組範圍或長度套到組好的頁面。
    const incoming = new Headers(request.headers);
    for (const key of ['if-none-match', 'if-modified-since', 'range', 'if-range']) incoming.delete(key);
    const asset = await env.ASSETS.fetch(new Request(request, { headers: incoming }));
    if (asset.status !== 200 || !asset.headers.get('content-type')?.startsWith('text/html')) return asset;

    const headers = new Headers(asset.headers);
    for (const key of ['content-length', 'content-range', 'accept-ranges', 'last-modified']) headers.delete(key);
    const tag = `"${page.digest}"`;
    headers.set('etag', 'W/' + tag);
    headers.set('x-site-sidebar', 'worker');
    const matches = request.headers.get('if-none-match')?.split(',').some(value =>
      value.trim() === '*' || value.trim().replace(/^W\//, '') === tag);
    if (matches || request.method === 'HEAD') {
      await asset.body?.cancel();
      return new Response(null, { status: matches ? 304 : 200, headers });
    }

    return new HTMLRewriter()
      .on('ol#related-list[data-sidebar]', replaceList(page.related))
      .on('ol#latest-sidebar[data-sidebar]', replaceList(page.latest))
      .transform(new Response(asset.body, { headers }));
  },
};
