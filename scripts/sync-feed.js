/**
 * 同步 feed.json 與 posts.json
 * 確保 feed.json 包含所有文章，並使用正確的 URL 格式
 */

const fs = require('fs');
const path = require('path');

const POSTS_PATH = path.join(__dirname, '../data/posts.json');
const FEED_PATH = path.join(__dirname, '../feed.json');
const CATEGORIES_PATH = path.join(__dirname, '../config/categories.json');

const { categoryMapping } = JSON.parse(fs.readFileSync(CATEGORIES_PATH, 'utf-8'));

function buildAbsoluteUrl(resourcePath) {
  if (!resourcePath) return null;
  if (resourcePath.startsWith('http://') || resourcePath.startsWith('https://')) {
    return resourcePath;
  }

  const normalizedPath = resourcePath.startsWith('/') ? resourcePath : `/${resourcePath}`;
  return `https://b-log.to${normalizedPath}`;
}

function generateUrl(slug, category) {
  const catSlug = categoryMapping[category] || 'uncategorized';
  return `https://b-log.to/${catSlug}/${slug}/`;
}

function createFeedItem(post) {
  const item = {
    id: post.slug,
    url: generateUrl(post.slug, post.category),
    title: post.title,
    content_text: post.summary,
    date_published: new Date(post.publishedAt).toISOString(),
    date_modified: new Date(post.updatedAt || post.publishedAt).toISOString(),
    tags: post.tags || [],
    authors: [{ name: post.author || 'Jason Chien' }]
  };

  // 如果有封面圖片，添加 image 欄位
  if (post.coverImage) {
    item.image = buildAbsoluteUrl(post.coverImage);
  }

  return item;
}

function main() {
  // 讀取檔案
  const posts = JSON.parse(fs.readFileSync(POSTS_PATH, 'utf-8'));
  const feed = JSON.parse(fs.readFileSync(FEED_PATH, 'utf-8'));

  // 建立現有 feed items 的 id 集合
  const existingIds = new Set(feed.items.map(item => item.id));

  // 找出缺少的文章
  const missingPosts = posts.filter(post => !existingIds.has(post.slug));

  // 統計
  let added = 0;
  let urlUpdated = 0;

  // 添加缺少的文章
  if (missingPosts.length > 0) {
    console.log(`發現 ${missingPosts.length} 篇缺少的文章：`);

    missingPosts.forEach(post => {
      console.log(`  + ${post.slug}`);
      const newItem = createFeedItem(post);
      feed.items.unshift(newItem); // 添加到開頭
      added++;
    });
  }

  // 建立 posts 的 slug -> post 映射
  const postMap = new Map(posts.map(post => [post.slug, post]));

  // 檢查並更新所有 metadata
  feed.items.forEach(item => {
    const post = postMap.get(item.id);
    if (post) {
      const newItem = createFeedItem(post);
      let itemChanged = false;

      // 比較並更新關鍵欄位
      // authors 也要比對：代筆文章發布後才把作者改成リップ，不比對的話 feed 會停在發布當下的作者
      const keysToCheck = ['url', 'title', 'content_text', 'image', 'tags', 'date_published', 'date_modified', 'authors'];
      
      keysToCheck.forEach(key => {
        // 簡單比較，如果是物件/陣列則轉字串比較
        const val1 = JSON.stringify(item[key]);
        const val2 = JSON.stringify(newItem[key]);
        
        if (val1 !== val2) {
          // 如果新值是 undefined (例如 image 被移除)，則刪除該欄位
          if (newItem[key] === undefined) {
            delete item[key];
          } else {
            item[key] = newItem[key];
          }
          itemChanged = true;
        }
      });

      if (itemChanged) {
        console.log(`  Metadata 更新: ${item.id}`);
        urlUpdated++; // 借用這個變數計數
      }
    }
  });

  // 按發布日期排序（最新的在前）
  feed.items.sort((a, b) => {
    return new Date(b.date_published) - new Date(a.date_published);
  });

  // 寫回檔案
  if (added > 0 || urlUpdated > 0) {
    fs.writeFileSync(FEED_PATH, JSON.stringify(feed, null, 2));
    console.log(`\n完成：新增 ${added} 篇文章，更新 ${urlUpdated} 個 URL`);
  } else {
    console.log('feed.json 已是最新，無需更新');
  }
}

main();
