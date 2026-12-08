// 把一支影片連同貼文文字發到粉專（原生影片貼文，不是連結貼文）。
// 影片由 Facebook 自己從公開網址抓（file_url），文字和縮圖放在 data/facebook-video/<name>.txt、<name>-thumb.jpg。
// 只由 .github/workflows/facebook-video.yml 手動觸發。
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const graphApiVersion = process.env.FB_GRAPH_API_VERSION || 'v25.0';
const pageId = process.env.FB_PAGE_ID;
const pageAccessToken = process.env.FB_PAGE_ACCESS_TOKEN;
const name = process.env.VIDEO_NAME || '';
const videoUrl = process.env.VIDEO_URL || '';
const title = process.env.VIDEO_TITLE || '';
const dryRun = process.env.DRY_RUN === '1';

async function main() {
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error('VIDEO_NAME 只能是小寫英數和連字號');
  if (!/^https:\/\/b-log\.to\//.test(videoUrl)) throw new Error('VIDEO_URL 必須是 https://b-log.to/ 底下的網址');
  const dir = path.join(ROOT_DIR, 'data/facebook-video');
  const description = fs.readFileSync(path.join(dir, `${name}.txt`), 'utf8').trim();
  const thumbPath = path.join(dir, `${name}-thumb.jpg`);
  const hasThumb = fs.existsSync(thumbPath);

  const head = await fetch(videoUrl, { method: 'HEAD', cache: 'no-store' });
  if (!head.ok) throw new Error(`影片網址還讀不到：HTTP ${head.status}`);
  console.log(`影片：${videoUrl}（${head.headers.get('content-length')} bytes）`);
  console.log(`文字：${[...description].length} 字，縮圖：${hasThumb ? '有' : '沒有'}，標題：${title || '（無）'}`);

  if (dryRun) {
    console.log('DRY RUN，不送出。文字開頭：');
    console.log(description.slice(0, 120));
    return;
  }
  if (!pageId || !pageAccessToken) throw new Error('缺 FB_PAGE_ID 或 FB_PAGE_ACCESS_TOKEN');

  const form = new FormData();
  form.append('access_token', pageAccessToken);
  form.append('file_url', videoUrl);
  form.append('description', description);
  if (title) form.append('title', title);
  if (hasThumb) form.append('thumb', new Blob([fs.readFileSync(thumbPath)], { type: 'image/jpeg' }), 'thumb.jpg');

  const endpoint = `https://graph-video.facebook.com/${graphApiVersion}/${encodeURIComponent(pageId)}/videos`;
  const response = await fetch(endpoint, { method: 'POST', body: form });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.error || !payload.id) {
    const e = payload.error;
    throw new Error(`Facebook 影片上傳失敗：${e ? `${e.message} (${e.type} ${e.code}/${e.error_subcode || '-'})` : `HTTP ${response.status}`}`);
  }
  console.log(`VIDEO_ID=${payload.id}`);

  // Facebook 還要一點時間處理影片，等到有結果再印出狀態和網址
  for (let i = 0; i < 20; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 15000));
    const q = new URLSearchParams({ fields: 'permalink_url,status,length', access_token: pageAccessToken });
    const info = await fetch(`https://graph.facebook.com/${graphApiVersion}/${payload.id}?${q}`).then((r) => r.json()).catch(() => ({}));
    const status = info.status || {};
    console.log(`STATUS=${JSON.stringify(status)} PERMALINK=${info.permalink_url || ''}`);
    if (status.video_status === 'ready' || status.video_status === 'error') break;
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
