#!/usr/bin/env bash
# GitHub Actions 的一次性工作目錄。新文章和 SVG 要在同一份 main 上完成轉圖及產頁。
set -euo pipefail
cd "$(dirname "$0")/.."
[[ ${GITHUB_ACTIONS:-} == true && ${GITHUB_REF:-} == refs/heads/main ]] || exit 1
git config user.name 'github-actions[bot]'
git config user.email 'github-actions[bot]@users.noreply.github.com'

for attempt in 1 2 3; do
  bash scripts/build-site.sh --consume
  git add -A -- index.html post.html about.html gadgets.html data/posts.json data/cover-sources.json \
    feed.json sitemap.xml assets/main.min.js assets/main-static.min.js assets/styles.min.css \
    content/img content/posts ':(glob)*/*/index.html'
  if ! git diff --cached --quiet; then
    git commit -m 'chore: sync content artifacts'
    # 不把舊產物 rebase 到別人剛推上去的新文章。
    git push origin HEAD:main || echo '推送未完成，重新核對 main'
  fi
  if [[ $(git rev-parse HEAD) == "$(git ls-remote --exit-code origin refs/heads/main | cut -f1)" ]]; then
    exit 0
  fi
  echo "第 ${attempt} 次同步期間 main 有變動，重新產生"
  git fetch --depth=1 --filter=blob:none origin main
  git reset --hard FETCH_HEAD
done
echo 'main 仍未同步，停止部署' >&2
exit 1
