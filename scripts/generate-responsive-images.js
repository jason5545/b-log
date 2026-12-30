const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { createHash } = require('node:crypto');
const HASH_PATH = path.join(__dirname, '../data/cover-sources.json');

const ROOT_DIR = path.join(__dirname, '..');
const POSTS_PATH = path.join(ROOT_DIR, 'data/posts.json');
const RESPONSIVE_WIDTHS = [480, 828, 1200];
const FORCE = process.argv.includes('--force');

function imageUrlToPath(imageUrl) {
  if (!imageUrl || /^https?:\/\//i.test(imageUrl)) return null;
  return path.join(ROOT_DIR, imageUrl.replace(/^\//, ''));
}

function getVariantPath(imagePath, width) {
  const parsed = path.parse(imagePath);
  return path.join(parsed.dir, `${parsed.name}-${width}w${parsed.ext}`);
}

async function generateVariant(imagePath, width, sourceWidth, changed) {
  const variantPath = getVariantPath(imagePath, width);
  const existed = fs.existsSync(variantPath);
  if (sourceWidth <= width || (existed && !changed && !FORCE)) return false;

  await sharp(imagePath)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 82, method: 6 })
    .toFile(variantPath);

  console.log(`✅ 已${existed ? '更新' : '產生'} ${path.relative(ROOT_DIR, variantPath)}`);
  return true;
}

async function main() {
  const posts = JSON.parse(fs.readFileSync(POSTS_PATH, 'utf8'));
  const coverImages = new Set(posts.map((post) => post.coverImage).filter(Boolean));
  // checkout 會重設檔案時間。用原圖內容判斷，避免每次發文都重壓舊圖。
  const previous = fs.existsSync(HASH_PATH) ? JSON.parse(fs.readFileSync(HASH_PATH, 'utf8')) : {};
  const hashes = {};
  let generatedCount = 0;

  for (const coverImage of [...coverImages].sort()) {
    const imagePath = imageUrlToPath(coverImage);
    if (!imagePath || !fs.existsSync(imagePath)) continue;

    const ext = path.extname(imagePath).toLowerCase();
    if (ext !== '.webp') continue;

    const digest = createHash('sha256').update(fs.readFileSync(imagePath)).digest('hex');
    hashes[coverImage] = digest;
    const metadata = await sharp(imagePath).metadata();
    if (!metadata.width) continue;

    for (const width of RESPONSIVE_WIDTHS) {
      if (await generateVariant(imagePath, width, metadata.width, previous[coverImage] !== digest)) {
        generatedCount++;
      }
    }
  }

  fs.writeFileSync(HASH_PATH, JSON.stringify(hashes, null, 2) + '\n');
  if (generatedCount === 0) {
    console.log('✅ 回應式圖片變體已是最新');
  } else {
    console.log(`完成！共產生 ${generatedCount} 個回應式圖片變體`);
  }
}

main().catch((error) => {
  console.error('❌ 產生回應式圖片失敗：', error);
  process.exit(1);
});
