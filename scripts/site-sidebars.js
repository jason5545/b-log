const { createHash } = require('node:crypto');

// 直接擷取產頁器輸出的完整清單，讓 Workers、GitHub Pages 和 20i 共用同一套選文與排版。
function createSidebars() {
  const lists = new Map();
  const pages = {};

  function extract(route, body) {
    const html = body.toString('utf8');
    const page = { digest: createHash('sha256').update(body).digest('hex').slice(0, 24) };
    let shell = html;
    for (const [key, id] of [['related', 'related-list'], ['latest', 'latest-sidebar']]) {
      const start = `<ol id="${id}" class="side-list" data-prerendered="true">`;
      const pos = shell.indexOf(start);
      const end = shell.indexOf('</ol>', pos + start.length);
      if (pos === -1 || end === -1 || pos !== shell.lastIndexOf(start)) {
        throw new Error(`${route} 必須有且只有一個完整的 #${id}`);
      }
      const list = shell.slice(pos, end + 5);
      if (list.includes('<ol', 1)) throw new Error(`${route} 的 #${id} 含有巢狀清單`);
      if (!lists.has(list)) lists.set(list, lists.size);
      page[key] = lists.get(list);
      // 索引不能寫進 HTML，否則新增文章使索引重排時，舊文章又要全部上傳。
      const marker = `<ol id="${id}" class="side-list" data-sidebar></ol>`;
      shell = shell.slice(0, pos) + marker + shell.slice(end + 5);
    }
    pages[route] = page;
    return Buffer.from(shell);
  }

  return { extract, serialize: () => JSON.stringify({ lists: [...lists.keys()], pages }) };
}

module.exports = { createSidebars };
