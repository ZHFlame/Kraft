/* 生成 /search.json：标题 / 分类 / 标签 / 摘要 + 正文纯文本（截断），供前端本地过滤 */
const strip = (html) => String(html || '')
  .replace(/<figure[\s\S]*?<\/figure>/g, ' ')
  .replace(/<pre[\s\S]*?<\/pre>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&[a-z]+;/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

hexo.extend.generator.register('kf_search', function (locals) {
  const posts = locals.posts.sort('-date').toArray();
  const data = posts.map(p => ({
    t: p.title,
    u: '/' + p.path,
    d: p.date.format('YYYY-MM-DD'),
    c: (p.categories && p.categories.length) ? p.categories.first().name : '未分类',
    g: p.tags ? p.tags.toArray().map(x => x.name) : [],
    x: strip(p.content).slice(0, 3000)
  }));
  return { path: 'search.json', data: JSON.stringify(data) };
});
