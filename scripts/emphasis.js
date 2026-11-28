/* 中文加粗修复
 * CommonMark 规定：闭合的 ** 若前面是标点、后面紧跟汉字，则不算右翼定界符 → ** 原样输出。
 * 例：**状态估计（state estimation）**算法  → 渲染成字面量。
 * 这里在渲染前把这类片段转成 <strong>（hexo-renderer-markdown-it 默认 html: true），
 * 输出干净，不在正文里留零宽字符。
 */
const CJK = '\\u2e80-\\u9fff\\u3000-\\u303f\\uff00-\\uffef';

function fix(text) {
  const re = new RegExp('\\*\\*([^*\\n]{1,120}?)\\*\\*(?=[' + CJK + '])', 'g');
  return text.replace(re, '<strong>$1</strong>');
}

hexo.extend.filter.register('before_post_render', function (data) {
  const src = data.content || '';
  const codeRe = /(```[\s\S]*?```|`[^`\n]*`)/g;
  let out = '', last = 0, m;
  while ((m = codeRe.exec(src))) {
    out += fix(src.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  out += fix(src.slice(last));
  data.content = out;
  return data;
});
