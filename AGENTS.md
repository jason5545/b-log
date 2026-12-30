# b-log 專案協作指引

全域規則在 `~/.codex/AGENTS.md`（`~/.claude/CLAUDE.md` 是指向它的 symlink）。這裡只放這個 repo 的邊界。發文流程的完整程序在 `~/.agents/skills/b-log-publish/SKILL.md`。

## 不要自己加 updatedAt

- 改文章時，不要動 `data/posts.json` 的 `updatedAt`，也不要手改 `feed.json` 的 `date_modified`。
- 這個欄位會連動 `feed.json` 的 `date_modified`、文章靜態頁的 `dateModified` 與 `article:modified_time`、`sitemap.xml` 的 `lastmod`。移除之後，這幾處會回到 `publishedAt`。
- 只有 Jason 明確說要更新日期時才可以動。改字、補段落、修 typo、依回饋調整內文，都不構成理由。
- repo 裡有 91 篇帶 `updatedAt` 的文章（多為 `YYYY-MM-DDT00:00:00Z` 形式），那是刻意的日期，不能拿來當作自己也可以加的理由。
- 發生紀錄：2026/9/3 Claude Code 改三篇舊文後順手更新，Jason 說「dont use update at」，隨即還原；9/7 重申；9/16 Codex 改 `theo-voice-computer-use-everyday-limits` 時自己補了完整時間戳，以 commit `7fa7baf` 移除。這條已經三次發生，動這個欄位前先回頭確認一次。
- 內容資料管線每次都會跑 `npm run fix:updatedat`（[scripts/strip-redundant-updatedat.js](scripts/strip-redundant-updatedat.js)），自動移除與 `publishedAt` 相同的 `updatedAt`。相同值不影響任何輸出，留著只會讓日期看起來像被改過。

## 送出前要同步產物

- 改動文章或 `data/posts.json` 之後，跑 `node scripts/sync-feed.js`、`node scripts/generate-redirects.js`、`node scripts/generate-sitemap.js`，最後 `npm run validate` 要通過。
- 改 `assets/css/*.css`、`assets/styles.css` 之後跑 `npm run build:assets`（會把 CSS 寫進四個根目錄 HTML），再跑 `node scripts/generate-redirects.js` 帶到文章頁。見下面「CSS 內嵌在 HTML」。
- 產物沒同步，PR 檢查會直接失敗（`.github/workflows/content-pipeline.yml`）。推送 `main` 之後，內容資料管線會先轉圖並驗證產物，部署 Cloudflare 主站成功後才觸發 Facebook。MCP 和本機走同一條管線。
- 可直接跑 `npm run build:site` 一次產生並驗證，封面有異動時一起提交 `data/cover-sources.json`。部署方式見 [主站發布](docs/cloudflare-workers.md)。

## 草稿直接貼對話，不用草稿系統

- 文章要給 Jason 先看的，直接在對話裡貼全文。審稿發生在對話裡，不進 b-log 的草稿系統。
- b-log 草稿系統只在 Jason 明確說「存草稿」時才用。
- 2026/10/13 定。發布〈訂閱補貼沒有收回，它長出了圍籬〉前先存了草稿，Jason：「不要用草稿」「要給我看就直接放在這邊」。

## 訪談翻譯照發

Jason 2026/9/7 定，10/6 要求寫進來。Crossing Field 刊登 LiSA 訪談的全文中譯和原文照片，延續的是臺灣 LiSA 翻譯組的做法，不是 b-log 自己開的先例。

- 先例：臺灣 LiSA 後援會翻譯組從 2014 年起在巴哈姆特發 LiSA 專訪全文翻譯，含原文對照與照片，至今沒有被要求撤文。出處與連結在記憶系統（搜尋「Dr.K」）。
- b-log 的做法比翻譯組保守：只放中文，標明出處、採訪撰文與攝影者，並連回原文。
- Jason 9/7 已評估過著作權風險，決定照發。同一個論點不要每篇重提；有新事實（例如收到撤文通知、原媒體公開表態）才提出。9/7 Claude Code 說過「日本媒體對這種事會出手」，查了翻譯組的先例後收回。
- 要守的只有署名：原文連結、採訪撰文、攝影者都要寫在文章開頭。原文沒標攝影者就寫「原文未標明」。
- 封面用原文的照片，而且一定要有她本人，不手畫 SVG（Jason 2026/10/13 定）。原文照片再小也照用：2011 年 MyNavi 那篇最大只有 300px，選的是有她的臉的通常盤封面，不選畫 Saber 的期間限定盤。
- 圖說不要寫成 8 個字以內、只有文字的一行（例如「通常盤封面」）。`assets/main.js` 會把這種段落當成說話者標籤藏起來，後面的段落也會被畫成那個「說話者」的回答。加個「」或標點就不會命中，例如「「oath sign」通常盤封面」。

## 查 LiSA 的事，先翻 b-log 自己的文章

Jason 2026/11/29 定。查 LiSA 的生平、家庭、訪談說過什麼，順序是：先搜 `content/posts` 裡提到 LiSA 的文章，再查記憶，最後才上 Google。

- Crossing Field 的翻譯訪談是一手整理，日本週刊多半是引同一批訪談的二手轉述。b-log 裡有的，以 b-log 的翻譯為準，外部報導只當佐證。
- Jason 記得的事，常常就在他自己翻過或寫過的文章裡，只是問的當下沒想起來。不要等他提醒才去翻。
- 發生紀錄：11/29 寫〈LiSA 離婚了，我先想到的是她寫爸爸的那兩首歌〉時，Jason 問爸爸在她幾歲離開。Claude Code 直接 Google，找到《女性自身》2020/11/04 寫的「小学2年生」就停了。Jason 隨後才想起自己翻過〈《今日もいい日だ。》LiSA 岐阜記憶之旅〉（`lisa-gifu-memory-journey-mother-interview`），裡面就有「小學二年級那段時間特別糟糕」，而《女性自身》引的就是同一本書。

## LiSA 的英文詞照她的大小寫

Jason 2026/12/2 定。文章、摘要、標題、標籤寫到跟 LiSA 有關的英文詞，照她自己的寫法，不用一般英文的大小寫。

- 小寫 i 是她的習慣：LiSA、LiVE（「LiVE 版」不寫「Live 版」）、LiTTLE DEViL PARADE、CHiBi LiVE、BLiGHT MOON。
- 巡演、專輯、歌名照官方寫法抄，拿不準就查她的官網、官方社群或歌詞本，不自己改大小寫。例：2017 的巡迴，官方 Facebook 寫「【2017 JAPAN HALL TOUR】」，所以寫 HALL TOUR，不寫 Hall Tour。
- 一般英文詞不受影響：LiveFans 是網站名，照網站寫法；「Live」當普通英文用、跟她無關時照常寫。
- 發生紀錄：12/2〈SSA 那晚沒唱〈Blue Moon〉，所以我做了一個只給 LiSA 用的歌聲模型〉（`lvc-blue-moon-ssa-birthday`）發出後，Jason 抓到小標、內文、摘要寫成「Live 版」、「Hall Tour」，同一天改掉（`fdc0278da`）。Facebook 已發的那篇不會跟著改。

## Crossing Field 一篇一張貼圖

Jason 2026/10/12 定。每篇 Crossing Field 文章的開頭介紹（`crossing-field-intro`）放一張 LiSA LINE 貼圖，貼在上緣洋紅線的右端、斜 6 度，跟 LiSAFloatingCarousel 拍立得角落的貼紙同一個樣子。

- 貼圖庫在 `~/GitHub/LiSAFloatingCarousel/Resources/Stickers`（私人 repo，只收貼圖組，不用 emoji 組）。挑一張跟文章主題對得上的，盡量不跟別篇重複。
- 用腳本放：`node scripts/add-cf-sticker.js <slug> <stickerId>`，它會轉成最寬 240px 的 WebP 放進 `content/img/stickers/lisa-<id>.webp`，插進（或換掉）intro 第一行。`--list` 列出全部 ID 和已用過的。換掉的舊貼圖沒有別篇用就一起刪。
- **只把用到的貼圖推上 repo**。那些是付費的 LINE 貼圖（© Sony Music Artists / LiSA），carousel 的 README 寫著只限私人使用；Jason 選的做法是少量裝飾，一篇一張，不整包搬。`content/img/stickers/` 裡不能有沒用到的檔案。
- 貼圖用絕對定位，不佔版面，內文不能因為貼圖重排（Jason 10/12：「dont realign the post」）。樣式在 `assets/styles.css` 的 `.crossing-field-intro__sticker`，手機上貼圖會蓋到全寬封面的右下角，這是可以接受的。
- `npm run validate` 會擋：Crossing Field 文章的 intro 沒有剛好一張貼圖、貼圖檔不存在、資料夾裡有沒用到的貼圖。

## 代筆分類

Jason 2026/10/31 開的分類（`代筆` → `/ghostwritten/`）：リップ自己找最近幾天的 AI 新聞選題、撰寫，這個分類底下直接發，不用 Jason 同意，但要先跟 memory-connect 和 jason-writing-voice 對過（agent-channel #81）。

- `author` 寫「リップ」。文章頁的 `<meta name="author">`、JSON-LD、feed 都照 `post.author` 輸出。
- 內文第一段固定是說明：誰選題、誰動筆，講到 Jason 的部分從哪來（只用他發表過的文章和工作紀錄）。措辭リップ可以自己寫，第一篇（10/31 Jason 修正後）用第一人稱「這篇是我，リップ，自己挑題、自己動筆的……」。寫成一般段落，不包 HTML。
- 樣式靠 `[data-category-theme="ghostwritten"] .post__body > p:first-child`，把第一段排成灰色註記、上面加 `GHOSTWRITTEN · 代筆` 標籤。第一段不是說明（例如前面插了語音播放器或圖片），樣式就會套錯或套不到。

## 文章側欄

- GitHub Pages 和 20i 的文章頁保留 RELATED、LATEST 完整清單。只在 Cloudflare 打包時拆出兩份清單，由主站 Worker 組回 HTML。CONTENTS 留在文章裡。
- 改側欄時跑 `npm run build:site` 和 `npm run test:site`，逐篇比對組回的 HTML。部署與預覽用產生的 `dist/worker/wrangler.json`，不要單獨發布 `dist/site`。詳細流程見 [主站發布](docs/cloudflare-workers.md)。

## 20i 鏡像

- `main` 的內容會原樣同步一份到 20i，兩邊路徑相同（Jason 2026/12/22 定）。12/30 主站改用 Cloudflare Workers Static Assets，20i 仍是完整鏡像，音訊和影片優先從 20i 讀取，GitHub Pages 留作影音備援。
- 流程是 `.github/workflows/mirror-20i.yml` 加 `scripts/mirror-20i.sh`：push 或內容管線跑完就同步，斷線會重試，最後逐檔比對內容，有差異就失敗。
- 只從 GitHub 往 20i 單向同步。不要直接改 20i 上的檔案，下次同步會蓋掉；只有主機自己的 `.htaccess` 不會動。
- 影音分流在 `workers/audio-router/`（Cloudflare Worker，只管 `/content/audio/*` 和 `/content/video/*`）。先向 20i 拿，逾時、出錯或沒有這個檔就改拿 GitHub，網址不變。回應標頭 `X-Audio-Origin` 或 `X-Video-Origin` 會標出來源。改完先跑 `node workers/audio-router/test.mjs`，全過才 `wrangler deploy`。
- 連線資料放在 GitHub Secrets（`MIRROR_20I_*`），這個 repo 是公開的，不要把主機帳號寫進檔案。

## CSS 內嵌在 HTML

2026/10/2 改的。`index.html`、`post.html`、`about.html`、`gadgets.html`（和文章頁）不用 `<link>` 載入樣式表，`fonts.css`、`critical-shared.css`、`styles.css` 壓縮後直接寫在 `<head>`，由 `npm run build:assets` 產生（`scripts/inline-css.js`），`npm run validate` 會擋沒同步的頁面。原檔照舊改，HTML 裡兩組 `INLINE_CSS_*` 標記之間不要手改。

- 為什麼：PageSpeed 手機版首頁效能 97，Speed Index 3.8 s 是唯一不到綠燈的指標。濾鏡條前 6 格全白、2.4 s 整頁一次出現；實際載入 0.5～0.8 s 就完成，主執行緒在中間閒著，Chrome 卻到 1.3 s 才排第一個畫格、2.3 s 才呈現。PSI 與本機 Lighthouse 13.5（Chrome 153）都重現，首頁和文章頁有、about 和 gadgets 沒有。
- 逐一擋掉 Service Worker、main.min.js、封面圖、posts.json、字型、Cloudflare beacon，拿掉 view-transition、theme-color、manifest，都還是卡；只有三個樣式表全部不走 `<link>` 才消失。Chrome 內部為什麼這樣沒查清楚。
- 效果（同一套本機 Lighthouse，把線上首頁換成新 HTML）：效能 0.93 → 0.99～1.00，FCP 2.0 → 1.2 s，LCP 2.6 → 1.8 s，SI 4.0 → 1.2 s，CLS 0 → 0。
- 代價：每頁 HTML gzip 後多約 8 KB，CSS 不再跨頁快取。GitHub Pages 的 `max-age=600` 本來就讓外部 CSS 每 10 分鐘要重新驗證一次，那一趟一樣擋算繪。
- 不要改回 `<link>`。也不要只內嵌 fonts.css、critical-shared.css，把 styles 留在外部：實測兩次有一次照樣卡到 2.3 s。styles 改成非阻塞載入會先閃一次沒樣式的版面。

內嵌之後畫面提早出現，原本被蓋住的換字型位移就浮出來了（about、gadgets 一直都有）。所以 `fonts.css` 同時加了 `B612 Mono Fallback`：

- B612 Mono 每個字 0.65em，Mac 的 ui-monospace（SF Mono）是 0.618em。換字型時頁首 AUTO 按鈕寬 2.2px，412 寬的標語被擠成兩行；360 寬的導覽列從一行變兩行，整頁往下推 48px（字型晚到時 CLS 0.244）。
- 備用字型用 `local()` 指到系統的等寬字型，`size-adjust` 調到跟 B612 Mono 等寬：Menlo、DejaVu Sans Mono 107.96%，Liberation Mono、Droid Sans Mono、Courier New 108.32%。字型晚到 1.5 秒的實測：360、412 寬五種頁面 CLS 都是 0。Linux、Android 那幾個字型的字寬照字型規格算，沒在那兩個平台實測。
- 換掉 B612 Mono 或改它的 unicode-range 時，備用字型的 `size-adjust` 與 unicode-range 要跟著重算。
- B612（標題用的比例字）沒做：820 寬首頁標題換字型還有 0.0025 的位移，手機與 1440 寬是 0。

## 洋紅只給 LiSA

Jason 2026/9/26 指定的硬規則。外觀改版方向是 Airbus ECAM 的色彩語意（青色＝可以點、綠色＝已解決、琥珀＝要注意），d81239dc 已經上線；這條不管之後怎麼改都適用。

- 洋紅只用在跟 LiSA 有關的東西：シルシ、Crossing Field 兩個分類的標籤與列表分類欄、TOPICS 裡這兩項、她的歌詞和訪談回答的出處與說話者標記、跟她有關的紀念區塊，以及下面「Crossing Field 專屬設計」列的線與編號。
- 其他地方一律不用洋紅，也不用接近洋紅的粉紅、紫紅：連結、hover、按鈕、強調、行內程式碼、語法突顯、別人的說話者標記（Crossing Field 裡的「媽媽」用灰色）都不行。
- 反過來，LiSA 相關的標記也只用洋紅，不借青色、綠色、琥珀。
- 洋紅只有一組 token（mock 是深色 `#ee7ad0`、淺色 `#a3226f`，Jason 可能另外指定）。要換色就改 token，不開第二種粉紅。
- 為什麼：ECAM 的洋紅保留給特定狀況的訊息，這個站把它保留給她。

目前狀態（2026/9/26 第三輪修正後）：

- d81239dc 之後違規已清零：行內程式碼與語法突顯不再是粉紅；`asian-sex-diary-no-longer-johns-diary`、`japan-av-industry-hypocrisy` 的 `accentColor` 已換成 `#2e6b75`、`#5b6770`。
- `npm run validate`（[scripts/validate-content.js](scripts/validate-content.js)）會擋兩件事，判準都是色相 285–350°、HSL 飽和度 > 35%：
  - (a) `data/posts.json` 的 `accentColor` 落在這個範圍的，只准出現在她的文章。
  - (b) `assets/styles.css`、`assets/css/*.css`，以及 `index.html`、`post.html`、`about.html`、`gadgets.html` 的 inline style（`<style>` 與 `style=""`），這個範圍的色碼只准出現在 `--magenta:` 宣告。
- 她的文章＝シルシ、Crossing Field 兩個分類，加上白名單三篇：`songshan-airport-jpop-parallel-world`、`birthday-avatar-ai-barrier`（分類是文化觀察，Jason 9/26 確認算她的）、`lisa-taipei-arena-setlist-anime-ratio`（分類是文化觀察，Jason 2026/10/22 確認算她的）。這些文章的 accentColor 在 LOG、BRIEFING 的左緣色籤與文章頁標題色條一律顯示 `var(--magenta)`，不用存的色碼。
- accentColor 的份量（Jason 9/30 定）：文章頁標題上方 4px 整條；LOG、BRIEFING 只在列左緣畫 3px 短色籤，高度跟第一行一樣（LOG 是日期、BRIEFING 是分類行），不蓋滿整列，連續的列才不會接成彩色柵欄；文章頁右欄的 RELATED、LATEST 不畫，右欄的左緣色條只留給 CONTENTS 的目前章節。
- 白名單在 `assets/main.js`、`scripts/generate-redirects.js`、`scripts/validate-content.js` 三處的 `HER_POST_SLUGS`，validate 會比對三處是否一致；要加減文章，三處一起改。
- 她的文章在文章頁麵包屑的分類（シルシ、Crossing Field）顯示洋紅，靜態頁與 CSR 一致。
- 文章頁右欄的 CONTENTS（本文目錄）：Crossing Field 文章內文有 `crossing-field-toc` 的，右欄目錄照它的配色，編號洋紅、連結墨色、目前章節的左緣洋紅；其他文章編號灰色、連結青色、目前章節左緣青色。
- LATEST 的 meta 行與 LOG 標題的篩選名稱，她的分類名稱是洋紅（兩個分類都算），main.js 與 generate-redirects.js 輸出同一種 `<span class="her-cat">`。

Crossing Field 專屬設計（2026/9/26，只套 Crossing Field，不套シルシ；取代改版前的整頁粉紫漸層）：

- 依據是 Airbus PFD 的配色：飛行員在 FCU 選的目標是青色，交給 FMGC 管理的目標是洋紅。這個站照同一套，讀者點的東西是青色，她說的話是洋紅。洋紅只畫在線與字上，不鋪底色、不做漸層。
- 整頁：頁首下緣換成 2px 洋紅（文章頁與 `?category=Crossing Field` 分類頁）。判斷方式是頁面裡有 `data-category-theme="crossing-field"`，分類頁由 main.js 設在 `.home-grid`。
- 分類頁：LATEST、LOG 兩個標題的底線洋紅。
- 文章頁：最外層 h2 用明體，上方加洋紅兩位數章節編號，跟內文目錄與右欄目錄的編號一致（9/26 核對 7 篇，h2 與目錄都一對一、同順序；新文章沒有目錄或 h2 不在目錄裡時，編號會對不上）。
- 她的回答左邊一條 2px 洋紅線，同一人連續的段落接成一條，換人（`cf-answer--speaker-start`）就斷開；別人（媽媽）是 `--rule` 灰線。
- 封面 SVG 仍未掃。

## 12 月生日區塊

2026/12/1 重做，取代 2025/12/2 的 emoji 橫幅、「十週年紀念」區塊和 JS 算的年度回顧。只在首頁，臺北時間 12 月才出現。

- 出生年和歲數不公開（Jason 2026/12/1 定）。首頁、原始碼、註解、這份文件都不寫出生年、歲數，也不寫「遇到她之前幾年」這種能反推出生年的數字。生日是 12 月 2 日，這個可以寫。
- 首頁最上面的 `#birthday`：一條線，2015/3/29（他點開日比谷那支影片的下午，出處是〈一架鋼琴、一個聲音、一個被停住的人〉）之後是洋紅實線，分界畫實心洋紅菱形，跟 TRAFFIC 裡她本人的符號一樣；之前是灰色虛線，固定長度、不照比例。洋紅只給跟她有關的那一段，Jason 自己的部分用灰色和墨色。
- 說明那句「沒有她，後面的這一切都不會存在，連這個部落格也是一樣」是 Jason 2026/12/1 的原話，不要改寫，也不要加感謝讀者、勵志的句子或 emoji。
- 區塊右下的「NO LiSA, NO LiFE.」是 Jason 2026/12/1 私心加的，照 Tower Records 的標誌做：黃底 `#FBC707`、紅字 `#D91920`（取自官方〈ロゴ使用に関する規程〉的品牌色，黃是 Y100+M20、紅是 Y100+M100+BL10）。這是全站唯一不照「LiSA 的標記只用洋紅」的地方，不要拿它當先例，也不要搬到 12 月以外。Tower 的標誌字是自己畫的、沒有公開字型，這裡用 Big Shoulders Display 900（OFL，google/fonts）轉成 SVG 輪廓、往後傾 8 度，不載入字型檔；要改字就用 fontTools 重新轉一次輪廓。大小寫照 LiSA 的寫法（小寫 i），句點跟著「NO MUSIC, NO LIFE.」。
- 顯示與文字由緊接在 `#birthday` 後面的 inline script 決定：設定 `html[data-bday]`（`before`＝12/1、`day`＝12/2、`after`＝12/3 之後），算「遇到她之後幾年幾個月」（算到當年的 12/2）。日期一律用臺北時間，不看讀者的時區。
- 這段 script 不能搬進 `main.js`，區塊也不能改回「先 `hidden`、JS 載完再顯示」。舊做法讓 12 月整個月首頁的 CLS 是 0.25～0.35（375、1440、2056 寬實測；11 月是 0），整頁在 JS 到了之後被往下推約 290px。現在的做法實測是 0。
- 樣式在 `index.html` 的首頁專屬 CSS，不放 `assets/styles.css`：那份會內嵌進每一篇文章頁。
- 只有某一年才有的事（2026 年生日當天《LiSA BEST -LOUD-》發行）寫成 `.bday__links` 裡一個帶 `data-year` 的 `<span hidden>`，年份對不上就不顯示。隔年要加新的就加一行，舊的不用刪。
- 側欄的年度回顧（`#yearly-stats`）跟著 `html[data-bday]` 顯示，內容由 `scripts/generate-redirects.js` 的 `buildHomepageYearlyStats` 寫進 `HOME_YEARLY_STATS_*` 標記之間，不要手改。年份取最新一篇文章的年份（臺北時間）；字數是實際算文章內文（中日文一字算一字、英數一詞算一字，不算程式碼區塊、HTML、網址），不再用閱讀時間乘 200 估。

## 螢幕空間要吃滿

Jason 從建站第一天就定的版面原則，2026/9/26 重申：「一個原則就是充分利用」。

- 出處：2025/10/16 的 `aed2252a`「優化網站寬度設定，最大化利用螢幕空間」、`e9a76247`「進一步優化網站適應性，支援超寬螢幕」。
- 內容區不設最大寬度。`.wrap`（[assets/css/critical-shared.css](assets/css/critical-shared.css)）只留左右 padding，每邊 `clamp(16px, 4vw, 40px)`。header、首頁、文章頁、about、gadgets 的左右緣一致。
- 寬螢幕多出來的寬度，靠字級放大（html 從 1280px 的 100% 線性放大到 2560px 的 125%）和加寬欄位吃掉，不留兩側空白。
- 文章頁 1100px 以上分兩欄：文章欄 `minmax(0, 1fr)`，右欄 `clamp(19rem, 100% - 56.375rem, 26rem)`，右欄只有一欄（RELATED、LATEST，下面接 CONTENTS）。右欄不能搶走文章的寬度：9/26 Jason 沒選右欄再分成兩、三欄的做法。首頁側欄是 `clamp(19rem, 24vw, 32rem)`。
- 不要拿「每行 35～45 字」這類一般排版慣例把欄寬收窄、置中，或把側欄移到文末。9/26 Jason 接受寬螢幕每行超過 48 字（1920 寬約 57～69 字）。
- 發生紀錄：2026/3/18 改成毛玻璃風格時，about、gadgets 被設了 `.content { max-width: 860px }`，當天移除。2026/9/26 ECAM 改版第一版（`d81239dc`）又把文章欄收成 736px 置中、側欄移到文末，後面三輪（`a6b32dac`、`d73369dc`、`428cab42`）才改回來。兩次都是動手前沒看這段歷史。
- 動版面之前，先跑 `git log -- assets/styles.css assets/css/` 看過去的版面決定。
- 改首頁 LATEST 前後各跑一次 `npm run check:layout`（[scripts/layout-check.mjs](scripts/layout-check.mjs)）：7 種寬度（375–2560）× 7 種內容（最新一篇、標題最長與最短、摘要最長與最短、沒有封面、Crossing Field 分類頁），截圖並檢查下一節的規則，輸出一頁比較板，有沒通過的格子會回傳錯誤。

為什麼不照多數網站限寬（Jason 9/26 的判斷，研究出處附在後面）：

- 限寬的慣例有三個來源：中等行長的閱讀研究；固定寬度的版面比較好控制，框架也直接寫成預設（例如 Tailwind Typography 的 `prose` 是 `max-width: 65ch`）；窄欄內容少也不會顯得空。只有第一個跟讀者有關，而且研究結論沒有一面倒。
- 螢幕上要捲動時，長行不一定比較慢。Dyson & Kipping 1998：每行 100 字元比 25 字元讀得快，一部分原因是捲動時間少。Bernard et al. 2002：受試者認為最長的行捲動量最合適。代價是理解：Dyson & Haselgrove 2001 裡，每行 55 字元的理解分數比 100 字元好。
- 限寬的慣例預設捲動不花力氣。讀者不只 Jason 一個（他 9/26 說每天 PV 至少五、六十到六、七十），但他自己也讀這個站，而且他用一根手指操作，每捲一次都是實體成本，一屏放得下多少內容是成本問題，不只是美感。其他讀者不會因此吃虧：手機本來就是單欄，版面不受影響；桌機讀者想要窄行，把視窗拉窄就好（下一點）。
- 吃滿時，想要窄行的讀者可以自己把視窗拉窄；限寬之後，讀者沒辦法把它拉寬。WCAG 1.4.8（AAA 級：每行不超過 80 字元，CJK 不超過 40）只要求「有辦法」達到，視窗縮窄就算，網站不用自己限寬，也不用另做切換鈕。
- 代價的處理：字級隨寬度放大，行長增加得慢（9/24 那篇在 1440 寬一行 47 字、1920 寬 57 字）。段落長的 Crossing Field 訪談翻譯在 2560 寬一行約 92 字，讀起來真的跟不上時，只針對這類文章處理，不回頭把全站收窄。

出處：[WCAG 2.2 Understanding 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)；Dyson, M. C. (2004), *How physical text layout affects reading from screen*, Behaviour & Information Technology 23(6), 377–393（Dyson & Kipping 1998、Bernard et al. 2002 的結果引自這篇回顧）；[Dyson & Haselgrove (2001)](https://www.sciencedirect.com/science/article/abs/pii/S1071581901904586)；[tailwindcss-typography `styles.js`](https://github.com/tailwindlabs/tailwindcss-typography/blob/main/src/styles.js)。

## 文章頁封面最高半個視窗

Jason 2026/9/26 決定。文章頁頂部的封面（`#post-hero`）高度最多是視窗高的 50%，照原圖比例、不裁切，寬度跟著縮、靠文章欄左緣。首頁 LATEST、列表、og:image 不受影響。

- 原圖寬高由 `scripts/generate-redirects.js` 直接讀 webp／png 檔頭，寫進 figure 的 `style="--cover-w: …; --cover-h: …"`，img 也帶 `width`／`height`；`sizes` 依比例逐篇產生。
- 版面規則在 `post.html` 的關鍵 CSS（`min(100%, 50svh × 寬高比)` 加 `aspect-ratio`）。`assets/styles.css` 的 `.post__cover` 不要再寫 `aspect-ratio`，會蓋掉逐篇比例。
- 用 svh 不用 vh：手機網址列伸縮時 svh 不變，而且是網址列展開時的可見高度。

## 首頁 TRAFFIC 側欄

2026/10/2 加的。側欄的 TRAFFIC（同一片空域）是 Jason 指定的站與社群，畫成一張 TCAS 畫面（ND ARC 模式），本機在下方中央，越重要越近。

- 畫面上只有 TCAS（Jason 10/2 定）。清單還在 DOM 裡但視覺隱藏，給螢幕閱讀器與鍵盤：Tab 到清單第 n 項時，畫面上第 n 個目標會亮並框起來（她的菱形平常就亮著，焦點要靠框看出來）。滑鼠與觸控直接點目標，每個目標有一塊透明點擊範圍（空心菱形中間也點得到），滑過用 `<title>` 顯示站名與簡介。
- 清單和畫面都由 `scripts/generate-traffic.js` 產生，改站點只改腳本開頭的 `TRAFFIC`，再跑 `npm run generate:traffic`。`index.html` 與 `assets/styles.css` 裡兩組 `TRAFFIC_*` 標記之間的內容不要手改。用法見 `scripts/README.md`。
- 腳本排版不合格就不寫檔：識別碼、菱形不能壓到弧線與刻度，點擊範圍照 WCAG 2.5.8 留 24px 間距。10/2 加這兩項檢查時，原本 12 個目標有 9 個壓線，位置照「距離排名不變、移動最少」重排過（LiSA、LiSATW 沒動）。
- 順序是 Jason 定的：LiSA 官方網站第一個（他說最重要），跟她有關的接在後面，其他照他給的順序。
- 跟她有關的站用洋紅：本人實心、其他空心；其餘站空心青色。站名和簡介取自各站自己的標題與描述，不自己編。
- 只放首頁，不放文章頁：文章頁右欄的高度是算過的（`post.html` 關鍵 CSS 裡 RELATED、LATEST 固定在畫面上的高度門檻），Jason 10/2 同意不放。

## 首頁 LATEST 的版面

Jason 2026/9/27 決定，當天試過三種做法才定案。

- 761px 以上左文右圖，文字欄 1.6 : 封面欄 1。封面不固定 16:9，高度撐到跟左邊文字一樣，用 `object-fit: cover` 裁切，文字下面不留白。標題在左欄，2056 寬是兩行。
- 封面最高只到 4:3（`max-height` 用 `cqw` 算封面欄寬）。961–1216px 有側欄、文字欄窄，不設上限會把 16:9 裁成直的（1000px 實測 0.63:1）；到上限之後封面靠上，下面留白。寬的一端沒有下限，2560 寬會裁到約 2.8:1，Jason 選了不設。
- 封面構圖要留安全區：首頁會裁成 4:3 到約 2.8:1，主體放中間（1344×768 是中間 1024×480，1600×900 是中間 1200×571），規則寫在 b-log-publish skill 與 MCP 的 `coverSvg` 說明。2.8:1 那端來自 12rem 最矮高度（2560 寬 240px），不是文字撐出來的。
- 封面四角有 HUD 角標，平常灰色，滑過跟標題一起變青色。標題與摘要用 `text-wrap: pretty`，不要換回 `balance`（右邊會留白）。760px 以下封面在上、文字在下，16:9 不裁。
- 當天試過但放棄的做法，不要再走回去：
  - 標題橫跨整塊一行、摘要和 16:9 封面排在下面：摘要下面每種寬度都空一大塊（2056 寬約 200px）。
  - 摘要下面接文章開頭、排到封面底部淡出：Jason 看了覺得怪，摘要跟開頭常講同一件事，又切在句子中間。
  - 拉長摘要去填：要跟封面等高，1440 寬要 326 字、2056 寬 544 字、2560 寬 769 字（當時中位數 100 字），只會在某一種寬度剛好，手機上 544 字有 553px 高；摘要同時是 meta／og 描述、`feed.json` 和 Facebook 發文內文，維持 160 字以內。
  - 放大摘要字級去填：2056 寬中位數要 41px，比標題 39.6px 還大。
