# 圖片自動轉換為 WebP 系統

## 📖 功能說明

自動將 `content/img/` 目錄下的圖片轉換為 WebP 格式，並更新 Markdown 文章中的圖片參照，提供最佳化的載入效能。

## 🎯 核心特色

- **自動化**：推送圖片後自動轉換
- **品質保證**：使用 sharp 套件，品質設定 85
- **原圖**：本機預設保留。CI 轉換成功後才移除，原稿仍在 Git 歷史
- **效能提升**：平均減少 15-35% 檔案大小
- **懶載入**：自動加入 `loading="lazy"` 屬性

## 🚀 使用方式

### 方法一：自動觸發（推薦）

1. 將圖片放到 `content/img/` 目錄
2. 提交並推送到 `main` 分支
3. GitHub Actions 自動執行轉換
4. 自動更新 Markdown 文章並提交

### 方法二：手動執行

```bash
# 1. 安裝依賴
npm install sharp

# 2. 轉換圖片
node scripts/convert-to-webp.js

# 3. 更新 Markdown 參照
node scripts/update-image-refs.js
```

## 📁 檔案結構

```
scripts/
├── convert-to-webp.js       # 圖片轉換腳本
├── update-image-refs.js     # Markdown 更新腳本
└── README-webp.md          # 本說明文件

.github/workflows/
└── content-pipeline.yml     # GitHub Actions workflow
```

## ⚙️ 設定參數

### convert-to-webp.js

```javascript
const CONFIG = {
  imgDir: 'content/img',      // 圖片目錄
  quality: 85,                // 品質（0-100）
  alphaQuality: 85,           // 透明度品質
  method: 6,                  // 壓縮方法（0-6，6最佳）
  supportedFormats: ['.jpg', '.jpeg', '.png'],
};
```

### update-image-refs.js

將 Markdown 圖片、文章清單與 Feed 中已有對應 WebP 的圖片改用 `.webp`。每次以原圖內容和 `data/cover-sources.json` 比對，避免在新的 checkout 重新壓縮舊圖。

## GitHub Actions 觸發條件

MCP 和本機推送 `main` 後由[內容管線](../.github/workflows/content-pipeline.yml)依序處理 JPG、JPEG、PNG、SVG、縮圖和文章頁。轉換失敗時停止部署。

## 📊 效能指標

實測結果（LiSA 演唱會圖片）：

| 檔案 | 原始大小 | WebP 大小 | 節省 |
|------|---------|-----------|------|
| photo1.jpg | 152.6 KB | 115.8 KB | 24.1% |
| photo2.jpg | 195.3 KB | 156.9 KB | 19.6% |
| photo3.jpg | 312.3 KB | 303.5 KB | 2.8% |
| **總計** | **660.2 KB** | **576.2 KB** | **12.7%** |

## 🎨 瀏覽器相容性

- **WebP 支援**：Chrome, Edge, Firefox, Safari 14+
- **懶載入**：現代瀏覽器原生支援 `loading="lazy"`

## 🔍 疑難排解

### WebP 檔案未生成

檢查：
1. `sharp` 套件是否安裝：`npm list sharp`
2. 圖片格式是否支援：`.jpg`, `.jpeg`, `.png`
3. 檔案權限是否正確

### Markdown 未更新

檢查：
1. 圖片路徑是否正確（相對路徑）
2. 是否為外部連結（http/https 開頭會跳過）
3. 是否已經是 `<picture>` 標籤（避免重複處理）

### GitHub Actions 失敗

檢查：
1. workflow 檔案路徑：`.github/workflows/content-pipeline.yml`
2. 權限設定：`contents: write`
3. Actions 頁面的錯誤訊息

## 📝 注意事項

1. **保留原始檔案**：本機轉換保留原圖，CI 轉換成功後可從發文提交找回原圖
2. **冪等性**：重複執行不會產生重複轉換
3. **路徑正規化**：自動將反斜線轉換為正斜線（Web 標準）
4. **UTF-8 相容**：完整支援中文檔名

## 🔗 相關資源

- [sharp 文件](https://sharp.pixelplumbing.com/)
- [WebP 規範](https://developers.google.com/speed/webp)
- [MDN: picture 元素](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/picture)
