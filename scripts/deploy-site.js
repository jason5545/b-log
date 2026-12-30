// 本機推送 main 後和 CI 共用。路由獨立管理，部署權杖只需要此 Worker 的 Editor。
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { setTimeout: wait } = require('node:timers/promises');
const root = path.resolve(__dirname, '..');
const config = 'dist/worker/wrangler.json';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const expected = fs.readFileSync(path.join(root, 'dist/site/_headers'), 'utf8')
  .match(/^  X-Site-Revision: ([a-f0-9]{24})$/m)[1];
const latest = require('../data/posts.json').slice().sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))[0];
const route = '/' + require('../config/categories.json').categoryMapping[latest.category] + '/' + latest.slug + '/';
const article = fs.readFileSync(path.join(root, route, 'index.html'));

async function live(url) {
  try {
    const response = await fetch('https://b-log.to' + url, {
      method: url === route ? 'GET' : 'HEAD', redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
    const current = response.status === 200 && response.headers.get('x-site-revision') === expected;
    if (url !== route) return current;
    // 版本標頭也會出現在未組合的靜態檔，實際比對內容才能攔住缺少側欄的部署。
    const body = Buffer.from(await response.arrayBuffer());
    return current && response.headers.get('x-site-sidebar') === 'worker' && body.equals(article);
  } catch {
    return false;
  }
}

async function main() {
  if (git('branch', '--show-current') !== 'main' || git('status', '--porcelain')) {
    throw new Error('只部署已提交、工作目錄乾淨的 main');
  }
  const head = git('rev-parse', 'HEAD');
  if (git('ls-remote', '--exit-code', 'origin', 'refs/heads/main').split(/\s/)[0] !== head) {
    throw new Error('遠端 main 有變動，停止部署舊版本');
  }
  if (await live('/')) {
    console.log('主站已有這個版本，略過重複部署');
  } else {
    execFileSync(path.join(root, 'node_modules/.bin/wrangler'),
      ['deploy', '--config', config, '--message', 'b-log ' + head],
      { cwd: root, stdio: 'inherit' });
  }
  const urls = ['/', '/data/posts.json', '/feed.json', route];
  if (latest.coverImage?.startsWith('/')) urls.push(latest.coverImage);
  for (let i = 0; i < 48; i++) {
    const checks = await Promise.all(urls.map(live));
    if (checks.every(Boolean)) {
      console.log(`主站版本 ${expected} 已上線，核對 ${urls.length} 個網址`);
      return;
    }
    console.log('等待新版本', urls.filter((_, index) => !checks[index]));
    await wait(2500);
  }
  throw new Error('未確認主站更新，停止 Facebook 自動發文');
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
