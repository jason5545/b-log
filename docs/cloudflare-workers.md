# b-log 主站發布

`b-log.to/*` 由 Cloudflare Workers Static Assets 的 `b-log-site` 提供。DNS 仍指向 GitHub Pages，兩條更精確的影音路由由 `b-log-audio-router` 優先讀 20i，失敗時讀 GitHub Pages。保留 Pages、CNAME 和 20i 完整鏡像。主站發布不等待兩份備援。

## MCP 和本機都能發文

- MCP 照常在 `main` 提交文章、封面與資料。GitHub Actions 一次完成圖片轉換、縮圖、靜態頁、Feed、Sitemap 和驗證。產物需要更新時，由同一趟工作提交並接著部署，無須等待機器人提交觸發另一趟工作。
- 本機使用 Node.js 24 或更新版。安裝相依套件後，先跑 `npm run build:site` 再提交產物，含有變動的 `data/cover-sources.json`。推送後不必另做操作。手邊已有 Wrangler 權限，需要先行部署時，可在乾淨且與遠端同步的 `main` 跑 `npm run deploy:site`。SVG 等原圖交由 CI 統一轉換、移除並提交。
- 每次部署只打包公開資料到 `dist/site`。CI 略過影音內容，從 Git 索引檢查檔名和分段。比對封面內容的 SHA-256，新增、替換或缺少尺寸時才產生縮圖。
- 本機和 Actions 都根據公開檔案與部署設定計算 `X-Site-Revision`，同一版只需上傳一次。部署後核對首頁、文章清單、Feed、最新文章與封面，成功後才觸發 Facebook。只更新發文狀態不會重發主站。
- 補跑主站可手動執行「內容資料管線」。手動執行不會自動發 Facebook。20i 由獨立工作同步，每次推送與管線另有提交時各核對一次。

## 授權與路由

`b-log-production` 是只允許 `main` 分支部署的 GitHub Environment。變數 `CLOUDFLARE_ACCOUNT_ID` 和 Secret `BLOG_WORKER_TOKEN` 存在這個環境。更新權杖時選帳戶 API 權杖的「指定 Workers」，只勾 `b-log-site` 的 `Individual Workers Editor`。不需要 DNS 或 Workers Routes 權限。

主站路由在 Cloudflare 獨立管理，日常 CI 使用 `workers/site/wrangler.json`，不要在其中宣告 routes，也不要把網域改綁成 Worker Custom Domain。要重新設定路由時，由有路由管理權限的人確認兩條影音路由仍在，再執行 `npx wrangler triggers deploy --config workers/site/wrangler.json --route 'b-log.to/*'`。

## 檢查

```sh
npm run build:site
node workers/audio-router/test.mjs
curl -sSI https://b-log.to/
curl -sS -D - -o /dev/null --range 0-15 https://b-log.to/content/video/2026/sakanoshita-no-wakare.mp4
```

主站應有 `X-Site-Origin: cf-static` 與本機建置輸出的版本。影音回應應有 `X-Video-Origin` 或 `X-Audio-Origin`，可從標頭辨認當次使用 20i 或 GitHub。舊連結如 `/post.html?slug=...` 靠 `_redirects` 在主站內部改寫，保留原網址與查詢參數。
