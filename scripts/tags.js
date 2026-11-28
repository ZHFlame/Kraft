/* 三个 tag plugin：note / fold / label
   用法：
     {% note tip 小标题 %}正文（支持 markdown）{% endnote %}
     {% fold 点击展开 %}折叠里的内容{% endfold %}
     {% label 标签文字 %}
   类型：info(默认) / tip / warn / danger */

const ICON = { info: 'i', tip: '✓', warn: '!', danger: '×' };
const KIND = ['info', 'tip', 'warn', 'danger'];

function md(hexo, body) {
  try {
    return hexo.render.renderSync({ text: String(body || ''), engine: 'markdown' });
  } catch (e) {
    return String(body || '');
  }
}

hexo.extend.tag.register('note', function (args, content) {
  const argv = Array.isArray(args) ? args.slice() : [];
  let kind = 'info';
  if (argv.length && KIND.indexOf(argv[0]) > -1) kind = argv.shift();
  const title = argv.join(' ').trim();
  return '<div class="note ' + kind + '">'
    + '<div class="i">' + (ICON[kind] || 'i') + '</div>'
    + '<div class="txt">'
    + (title ? '<span class="nt">' + hexo.render.renderSync({ text: title, engine: 'markdown' }).replace(/^<p>|<\/p>\s*$/g, '') + '</span>' : '')
    + md(hexo, content)
    + '</div></div>';
}, { ends: true });

hexo.extend.tag.register('fold', function (args, content) {
  const title = (Array.isArray(args) ? args : [args]).join(' ').trim() || '展开';
  return '<details class="fold"><summary>' + title + '</summary>'
    + '<div class="body">' + md(hexo, content) + '</div></details>';
}, { ends: true });

hexo.extend.tag.register('label', function (args) {
  const text = (Array.isArray(args) ? args : [args]).join(' ').trim();
  return '<span class="label">' + text + '</span>';
});
