#!/usr/bin/env bash
# 僅 CI 使用 --consume，原圖已由發文者提交到 Git。
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -n $(find content/img -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.svg' \) -print -quit) ]]; then
  node scripts/convert-to-webp.js "$@"
  node scripts/update-image-refs.js
fi
npm run fix:updatedat
npm run build:assets
node scripts/generate-responsive-images.js
node scripts/sync-feed.js
node scripts/generate-redirects.js
node scripts/generate-sitemap.js
npm run validate
node scripts/package-site.js
