/* 生成 /atom.xml —— 零依赖的 Atom feed
   想用官方插件也可以：npm i hexo-generator-feed，然后把这里删掉。 */
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ENT[c]);

hexo.extend.generator.register('kf_feed', function (locals) {
  const cfg = hexo.config;
  const root = cfg.root || '/';
  const base = String(cfg.url || '').replace(/\/$/, '');
  if (!base) return [];                       // 没配 url 就不生成，避免输出一堆坏链接

  const posts = locals.posts.sort('-date').toArray();
  if (!posts.length) return [];

  const author = cfg.author || cfg.title;
  const updated = posts.reduce((a, p) => {
    const d = (p.updated || p.date).valueOf();
    return d > a ? d : a;
  }, 0);

  const entry = (p) => {
    const url = base + root.replace(/\/$/, '') + '/' + p.path;
    return [
      '  <entry>',
      '    <title>' + esc(p.title) + '</title>',
      '    <link href="' + esc(url) + '"/>',
      '    <id>' + esc(url) + '</id>',
      '    <published>' + p.date.toISOString() + '</published>',
      '    <updated>' + (p.updated || p.date).toISOString() + '</updated>',
      '    <author><name>' + esc(author) + '</name></author>',
      p.categories && p.categories.length
        ? p.categories.map((c) => '    <category term="' + esc(c.name) + '"/>').join('\n')
        : '',
      p.tags && p.tags.length
        ? p.tags.map((t) => '    <category term="' + esc(t.name) + '"/>').join('\n')
        : '',
      '    <summary>' + esc(p.description || '') + '</summary>',
      '    <content type="html">' + esc(p.content || '') + '</content>',
      '  </entry>'
    ].filter(Boolean).join('\n');
  };

  const xml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    '  <title>' + esc(cfg.title) + '</title>',
    '  <subtitle>' + esc(cfg.description || cfg.subtitle || '') + '</subtitle>',
    '  <link href="' + esc(base + root) + '"/>',
    '  <link rel="self" href="' + esc(base + root + 'atom.xml') + '"/>',
    '  <id>' + esc(base + root) + '</id>',
    '  <updated>' + new Date(updated).toISOString() + '</updated>',
    '  <author><name>' + esc(author) + '</name></author>',
    '  <generator uri="https://github.com/ZHFlame/Kraft">Hexo · Kraft</generator>',
    posts.slice(0, 30).map(entry).join('\n'),
    '</feed>'
  ].join('\n');

  return { path: 'atom.xml', data: xml };
});
