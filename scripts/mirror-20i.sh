#!/usr/bin/env bash
# 把 repo 根目錄原樣同步到 20i。TARGET 是 rsync 目的地（user@host:path/）
# DRY_RUN=1 只列出會改什麼
set -euo pipefail
cd "$(dirname "$0")/.."

: "${TARGET:?缺少 TARGET}"
KEY="${MIRROR_KEY:-$HOME/.ssh/mirror}"
HOSTS="${MIRROR_KNOWN_HOSTS:-$HOME/.ssh/mirror_known_hosts}"
export RSYNC_RSH="ssh -i $KEY -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$HOSTS -o ConnectTimeout=20 -o ServerAliveInterval=15"

# --delete 會刪掉對面多出來的檔案，來源不完整時寧可停下來
for f in index.html data/posts.json content/audio; do
  [[ -e $f ]] || { echo "❌ 來源缺少 $f，停止同步"; exit 1; }
done
[[ $TARGET == *:?*/ ]] || { echo "❌ TARGET 必須是 host:資料夾/"; exit 1; }

# 比內容不比時間（checkout 出來的檔案時間都是當下）；主機自己的 .htaccess 不碰
args=(-rlc --chmod=D755,F644 --delete-delay --delay-updates --timeout=120
  --exclude=/.git --filter='P .htaccess')

if [[ ${DRY_RUN:-} == 1 ]]; then
  rsync "${args[@]}" -ni ./ "$TARGET"
  exit 0
fi

for attempt in 1 2 3 4 5; do
  if rsync "${args[@]}" --stats ./ "$TARGET"; then
    diff=$(rsync "${args[@]}" -ni ./ "$TARGET" | grep -vE '^\.d' || true)
    if [[ -z $diff ]]; then
      echo "✅ 兩邊內容一致（第 ${attempt} 次）"
      exit 0
    fi
    echo "⚠️ 同步後仍有差異："; head -20 <<<"$diff"
  else
    echo "⚠️ 第 ${attempt} 次中斷"
  fi
  sleep $((attempt * 10))
done
echo "❌ 重試 5 次仍未同步完成"
exit 1
