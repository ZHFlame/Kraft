/* Kraft helpers */
const PALETTE = ['#2f4fc4', '#0f7a4b', '#7645c9', '#a8681a', '#1f6f8b', '#a84a6b'];

const strip = (html) => String(html || '')
  .replace(/<figure[\s\S]*?<\/figure>/g, ' ')
  .replace(/<pre[\s\S]*?<\/pre>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&[a-z]+;/g, ' ')
  .replace(/\s+/g, '');

hexo.extend.helper.register('kf_color', function (name, i) {
  const map = hexo.theme.config.category_colors || {};
  return map[name] || PALETTE[(i || 0) % PALETTE.length];
});

hexo.extend.helper.register('kf_cat', function (post) {
  if (post.categories && post.categories.length) return post.categories.first().name;
  return '未分类';
});

hexo.extend.helper.register('kf_catpath', function (post) {
  if (post.categories && post.categories.length) return post.categories.first().path;
  return '/categories/';
});

hexo.extend.helper.register('kf_no', function (post) {
  const n = post.abbrlink || post.date.format('DDD');
  return String(n).padStart(3, '0');
});

hexo.extend.helper.register('kf_excerpt', function (post, len) {
  const t = String(post.description || '').trim();
  if (!t) return '';
  return t.length > (len || 96) ? t.slice(0, len || 96) + '…' : t;
});

hexo.extend.helper.register('kf_words', function (post) {
  const n = strip(post.content).length;
  return n > 1000 ? (n / 1000).toFixed(1) + 'k' : String(n);
});

hexo.extend.helper.register('kf_minutes', function (post) {
  const n = strip(post.content).length;
  return Math.max(1, Math.round(n / 400));
});

hexo.extend.helper.register('kf_tags', function (post, n) {
  if (!post.tags || !post.tags.length) return '';
  const arr = post.tags.toArray().slice(0, n || 2).map(t => '#' + t.name);
  return arr.join(' ');
});

hexo.extend.helper.register('kf_stats', function () {
  const posts = hexo.locals.get('posts');
  const cats = hexo.locals.get('categories');
  let words = 0;
  posts.forEach(p => { words += strip(p.content).length; });
  return {
    posts: posts.length,
    cats: cats.length,
    wval: words >= 10000 ? (words / 10000).toFixed(1) + ' 万' : words.toLocaleString(),
    wunit: '字',
    words: words
  };
});

/* 统计文章里的代码块：语言 / 行数 */
hexo.extend.helper.register('kf_codestats', function () {
  const out = {}; let total = 0, blocks = 0;
  hexo.locals.get('posts').forEach(post => {
    const html = post.content || '';
    // 有语言的高亮块
    const re = /<figure class="highlight ([\w-]+)"[\s\S]*?<\/figure>/g;
    let m, rest = html;
    while ((m = re.exec(html))) {
      const lang = m[1].toLowerCase();
      const codePart = m[0].split('<td class="code">')[1] || m[0];
      const spans = (codePart.match(/<span class="line">/g) || []).length;
      const lines = spans || 1;
      out[lang] = out[lang] || { blocks: 0, lines: 0 };
      out[lang].blocks++; out[lang].lines += lines;
      total += lines; blocks++;
      rest = rest.replace(m[0], '');
    }
    // 未包 figure 的裸 pre
    const re2 = /<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g;
    while ((m = re2.exec(rest))) {
      const lang = (m[1] || 'plain').toLowerCase();
      const lines = (m[2].match(/\n/g) || []).length + 1;
      out[lang] = out[lang] || { blocks: 0, lines: 0 };
      out[lang].blocks++; out[lang].lines += lines;
      total += lines; blocks++;
    }
  });
  const list = Object.keys(out).map(k => ({ lang: k, ...out[k] })).sort((a, b) => b.lines - a.lines);
  return { list, total, blocks };
});

/* 目录：不依赖固定层级，取正文里最浅的一级作起点
   这样从 ### 开始写的文章（如 MINCO 那篇）也能出目录 */
const plain = (s) => String(s || '')
  .replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ')
  .trim();

hexo.extend.helper.register('kf_toc', function (html, depth, numbering) {
  const num = numbering !== false && numbering !== 'false';
  const maxDepth = Math.max(1, Math.min(4, depth || 2));
  const items = [];
  const re = /<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/g;
  let m;
  while ((m = re.exec(String(html || '')))) {
    const idm = /\bid=["']([^"']+)["']/.exec(m[2]);
    const text = plain(m[3]);
    if (!idm || !text) continue;
    items.push({ level: +m[1], id: idm[1], text });
  }
  if (!items.length) return null;

  const base = items.reduce((a, it) => Math.min(a, it.level), 6);
  const picked = items.filter(it => it.level >= base && it.level < base + maxDepth);
  if (!picked.length) return null;

  const root = { level: base - 1, children: [] };
  const stack = [root];
  picked.forEach(it => {
    const node = { level: it.level, id: it.id, text: it.text, children: [] };
    while (stack.length > 1 && stack[stack.length - 1].level >= it.level) stack.pop();
    stack[stack.length - 1].children.push(node);
    stack.push(node);
  });

  const draw = (nodes, prefix) => '<ol>' + nodes.map((n, i) => {
    const no = prefix ? prefix + '.' + (i + 1) : String(i + 1);
    return '<li><a href="#' + n.id + '">'
      + (num ? '<span class="toc-number">' + no + '</span>' : '')
      + '<span class="toc-text">' + n.text + '</span></a>'
      + (n.children.length ? draw(n.children, no) : '')
      + '</li>';
  }).join('') + '</ol>';

  return { html: draw(root.children, ''), count: picked.length, base: base };
});

/* 单篇代码量 */
hexo.extend.helper.register('kf_postcode', function (post) {
  const html = String(post.content || '');
  const blocks = (html.match(/<figure class="highlight\b/g) || []).length
    + (html.match(/<pre><code/g) || []).length;
  let lines = 0;
  const re = /<span class="line">/g;
  let m;
  while ((m = re.exec(html))) lines++;
  if (!blocks) return { blocks: 0, lines: 0 };
  return { blocks: blocks, lines: Math.max(lines, blocks) };
});

/* 相关文章：同分类 / 共同标签打分 */
hexo.extend.helper.register('kf_related', function (post, n) {
  const want = n || 3;
  const cats = new Set((post.categories || []).map(c => c.name));
  const tags = new Set((post.tags || []).map(t => t.name));
  const scored = [];
  hexo.locals.get('posts').forEach(p => {
    if (p._id === post._id || p.path === post.path) return;
    let score = 0;
    (p.categories || []).forEach(c => { if (cats.has(c.name)) score += 3; });
    (p.tags || []).forEach(t => { if (tags.has(t.name)) score += 2; });
    if (score > 0) scored.push({ post: p, score: score });
  });
  if (scored.length < want) {
    hexo.locals.get('posts').forEach(p => {
      if (p._id === post._id || p.path === post.path) return;
      if (scored.some(s => s.post._id === p._id)) return;
      scored.push({ post: p, score: 0 });
    });
  }
  scored.sort((a, b) => b.score - a.score || b.post.date.valueOf() - a.post.date.valueOf());
  return scored.slice(0, want).map(s => s.post);
});
