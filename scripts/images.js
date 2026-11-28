/* 正文图片懒加载 */
hexo.extend.filter.register('after_post_render', function (data) {
  data.content = data.content.replace(/<img\s+([^>]*?)>/g, function (m, attrs) {
    if (/loading=/.test(attrs)) return m;
    return '<img loading="lazy" decoding="async" ' + attrs + '>';
  });
  return data;
});
