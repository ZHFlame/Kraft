/* 主题自带 404 页：不需要站点额外放 source/404.md */
hexo.extend.generator.register('kf_404', function () {
  return {
    path: '404.html',
    layout: '404',
    data: { title: '404', layout: '404', path: '404.html', noindex: true }
  };
});
