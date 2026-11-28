/* 去掉 hexo-math 注入的 jsdelivr 外链，改成自托管 + 只在有公式的页面加载 */
hexo.extend.filter.register('after_render:html', function (str) {
  let out = str
    .replace(/<link[^>]+katex[^>]*>\s*/gi, '')
    .replace(/<link[^>]+hexo-math[^>]*>\s*/gi, '')
    .replace(/<script[^>]+katex[^>]*>\s*<\/script>\s*/gi, '');

  const hasMath = out.indexOf('class="katex"') > -1;
  const root = hexo.config.root || '/';
  const href = root + 'vendor/katex/katex.min.css';
  if (hasMath && out.indexOf(href) === -1) {
    out = out.replace('</head>', '  <link rel="stylesheet" href="' + href + '">\n</head>');
  }
  return out;
}, 20);
