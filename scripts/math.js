/* 公式规范化（构建期，不改源文件）
 * 1) 全角符号 → LaTeX：～ × ≤ ≥
 * 2) 跨行单 $ 块：
 *      $ A=
 *      \begin{bmatrix} ...
 *       $
 *    → $$...$$（遇到空行立即停止，绝不吞段落）
 * 3) 行内 "$ x_k $" → "$x_k$"（插件不认内侧空格）
 * 4) 删掉从 PDF / 网页复制公式时混进来的不可见字符（U+2061–U+2063），
 *    KaTeX 会报 unknownSymbol + No character metrics，而且在编辑器里根本看不见
 */
const stripInvisible = (s) => s.replace(/[\u2061-\u2063]/g, '');

const latexFix = (s) => s
  .replace(/～/g, '\\sim ')
  .replace(/×/g, '\\times ')
  .replace(/≤/g, '\\le ')
  .replace(/≥/g, '\\ge ');

function fixBlocks(md) {
  const lines = md.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // 只在行首是 $ 且不是 $ 独占、不是 $$ 时尝试
    if (/^\$[ \t]+\S/.test(line) && !/^\$\$/.test(line)) {
      let j = i + 1, body = [line.replace(/^\$[ \t]*/, '')], closed = false;
      while (j < lines.length && j - i <= 16) {
        const l = lines[j];
        if (/^[ \t]*$/.test(l)) break;                 // 空行 → 不是块
        if (/^[ \t]*\$[ \t]*$/.test(l)) { closed = true; break; }  // 收尾行
        body.push(l);
        j++;
      }
      if (closed) {
        out.push('$$', latexFix(body.join('\n')), '$$');
        i = j;
        continue;
      }
    }
    out.push(line);
  }
  return out.join('\n');
}

function fixInline(md) {
  return md.replace(/(?<!\$)\$[ \t]+([^$\n]{1,200}?)[ \t]+\$(?!\$)/g, (_, b) => '$' + latexFix(b) + '$');
}

hexo.extend.filter.register('before_post_render', function (data) {
  const src = data.content || '';
  const codeRe = /(```[\s\S]*?```|`[^`\n]*`)/g;
  let out = '', last = 0, m;
  while ((m = codeRe.exec(src))) {
    out += stripInvisible(fixInline(fixBlocks(src.slice(last, m.index)))) + m[0];
    last = m.index + m[0].length;
  }
  out += stripInvisible(fixInline(fixBlocks(src.slice(last))));
  data.content = out;
  return data;
});
