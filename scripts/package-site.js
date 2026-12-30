// 只打包網站提供的檔案。影音由獨立路由處理，部署工具和 Facebook 狀態留在 Git。
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist/site');

const pages = [
  'index.html', 'about.html', 'gadgets.html', 'post.html',
  'config/categories.json', 'data/posts.json', 'feed.json', 'sitemap.xml',
  'robots.txt', 'site.webmanifest', 'sw.js', 'docs/agent-api.md',
  'android-chrome-192x192.png', 'android-chrome-512x512.png',
  'apple-touch-icon.png', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon.ico',
];
const prefixes = ['assets/', 'content/posts/', 'content/img/', '.well-known/'];
const files = new Set(pages);
// 保留舊分類的轉址頁，也納入這次產生、尚未提交的新文章。
const paths = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  { cwd: root, encoding: 'utf8' }).split('\0');
for (const file of paths) {
  if (!prefixes.some(prefix => file.startsWith(prefix)) &&
      !/^[a-z0-9-]+\/[a-z0-9-]+\/index\.html$/.test(file)) continue;
  if (fs.existsSync(path.join(root, file))) files.add(file);
}
const { categoryMapping } = require('../config/categories.json');
for (const { category, slug } of require('../data/posts.json')) {
  if (!files.has(`${categoryMapping[category]}/${slug}/index.html`) ||
      !files.has(`content/posts/${slug}.md`)) throw new Error(`找不到文章頁或原文：${slug}`);
}

fs.rmSync(out, { recursive: true, force: true });
// 本機和 Actions 的 checkout 時間與提交可能不同，只比公開內容與部署規則。
const hash = createHash('sha256').update(fs.readFileSync(path.join(root, 'workers/site/wrangler.json')));
let bytes = 0;
function copy(file, target = file) {
  const source = path.join(root, file);
  const stat = fs.lstatSync(source);
  if (!stat.isFile() || stat.size > 25 * 1024 * 1024) throw new Error(`無法部署靜態檔案：${file}`);
  const dest = path.join(out, target);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const body = fs.readFileSync(source);
  hash.update(target).update('\0').update(String(body.length)).update('\0').update(body);
  fs.writeFileSync(dest, body);
  bytes += stat.size;
}
for (const file of [...files].sort()) copy(file);
for (const name of ['_headers', '_redirects']) copy('workers/site/' + name, name);
const release = hash.digest('hex').slice(0, 24);
const headers = path.join(out, '_headers');
fs.writeFileSync(headers, fs.readFileSync(headers, 'utf8').replace('/*\n', `/*\n  X-Site-Revision: ${release}\n`));
console.log(`主站版本 ${release}`);
console.log(`已打包 ${files.size} 個公開檔案，共 ${bytes} bytes（含規則）。`);
