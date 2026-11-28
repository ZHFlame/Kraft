/* 文章编号：1, 2, 3…（写在 front-matter 的 abbrlink 里）
   新文章不用手写编号——没有 abbrlink 的，在构建时按发布日期顺序接在当前最大值之后。
   已存在的编号永远不动，所以老文章的 URL 不会因为插入新文章而集体位移。 */
hexo.extend.filter.register('before_generate', function () {
  const posts = this.locals.get('posts').toArray();
  let max = 0;
  const seen = new Set();

  posts.forEach((p) => {
    const n = parseInt(p.abbrlink, 10);
    if (!isNaN(n) && n > 0) {
      if (seen.has(n)) hexo.log.warn('[Kraft] 编号重复：%s 用了 %d', p.title, n);
      seen.add(n);
      if (n > max) max = n;
    }
  });

  const missing = posts
    .filter((p) => isNaN(parseInt(p.abbrlink, 10)))
    .sort((a, b) => a.date.valueOf() - b.date.valueOf());

  if (!missing.length) return;
  missing.forEach((p) => {
    max += 1;
    p.abbrlink = String(max);
  });
  hexo.log.info('[Kraft] 分配编号：%s（共 %d 篇）',
    missing.map((p) => '#' + p.abbrlink + ' ' + p.title).join('，'), missing.length);
});
