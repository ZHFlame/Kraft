/* Kraft · app.js
 *
 * 两个生命周期：
 *   once —— 整个会话只跑一次：配色、抽屉、搜索浮层、阅读进度、回顶按钮、灯箱容器
 *   view —— <main> 每被 nav.js 换成另一页就跑一次：正文增强、卡片淡入、目录高亮、
 *           标题锚点、分享按钮、giscus 评论
 *
 * view 里的东西一律通过 KF.bootView() 重新初始化，卸载时把观察器/计时器交给
 * KF.onViewClean()，否则切两次页目录会双跳。
 */
(function () {
  'use strict';

  var KF = window.KF = window.KF || {};
  var root = document.documentElement;
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  KF.REDUCE = reduceMotion;

  /* ── 读屏播报（#kf-live 在 <main> 外面，跨页一直在） ─────────── */
  KF.say = function (msg) {
    var el = document.getElementById('kf-live');
    if (!el || !msg) return;
    el.textContent = '';                       // 先清空，读屏才会重读同一句
    setTimeout(function () { el.textContent = msg; }, 40);
  };

  /* ══════════════════════════════════════════════════════════════
   *  一次性部分
   * ══════════════════════════════════════════════════════════════ */

  /* ── 配色 ────────────────────────────────────────────────────── */
  function pref() { return localStorage.getItem('kf-scheme') || root.dataset.scheme || 'auto'; }
  function resolve(p) { return p === 'dark' || (p === 'auto' && mq.matches) ? 'dark' : 'light'; }

  function paint() {
    var d = resolve(pref());
    root.dataset.theme = d;
    document.querySelectorAll('#tbtn').forEach(function (b) { b.textContent = d === 'light' ? '☾' : '☀'; });
    document.querySelectorAll('.drawer .foot span').forEach(function (s) {
      s.classList.toggle('on', s.dataset.scheme === pref());
    });
  }
  function setPref(p) { localStorage.setItem('kf-scheme', p); paint(); }

  var btn = document.getElementById('tbtn');
  if (btn) btn.addEventListener('click', function () { setPref(resolve(pref()) === 'dark' ? 'light' : 'dark'); });

  /* 焦点困住：抽屉和搜索共用 */
  function trap(container) {
    return function (e) {
      if (e.key !== 'Tab') return;
      var f = container.querySelectorAll('a[href],button:not([disabled]),input,summary,[tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
  }

  /* ── 抽屉 ────────────────────────────────────────────────────── */
  var hbtn = document.getElementById('hbtn');
  var drawer = document.getElementById('drawer');
  if (hbtn && drawer) {
    var drawerTrap = trap(drawer);
    function closeDrawer() {
      drawer.setAttribute('hidden', '');
      hbtn.textContent = '☰';
      hbtn.setAttribute('aria-expanded', 'false');
    }
    function openDrawer() {
      drawer.removeAttribute('hidden');
      hbtn.textContent = '✕';
      hbtn.setAttribute('aria-expanded', 'true');
      var first = drawer.querySelector('a,button');
      if (first) first.focus();
    }
    hbtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (drawer.hasAttribute('hidden')) openDrawer(); else { closeDrawer(); hbtn.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!drawer.hasAttribute('hidden') && !drawer.contains(e.target) && e.target !== hbtn) closeDrawer();
    });
    document.addEventListener('keydown', function (e) {
      if (drawer.hasAttribute('hidden')) return;
      if (e.key === 'Escape') { closeDrawer(); hbtn.focus(); return; }
      drawerTrap(e);
    });
    drawer.querySelectorAll('.foot span').forEach(function (s) {
      s.addEventListener('click', function () { setPref(s.dataset.scheme); });
    });
  }

  /* nav.js 切页时要把抽屉收起来，不然移动端会带着一层蒙版进新页面 */
  KF.closeDrawer = function () {
    if (!drawer || !hbtn || drawer.hasAttribute('hidden')) return;
    drawer.setAttribute('hidden', '');
    hbtn.textContent = '☰';
    hbtn.setAttribute('aria-expanded', 'false');
  };

  mq.addEventListener('change', function () { if (pref() === 'auto') paint(); });
  paint();

  /* ── 阅读进度（#pbar 在 <main> 外面） ─────────────────────────── */
  var bar = document.getElementById('pbar');
  function onScroll() {
    if (!bar) return;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  KF.syncProgress = onScroll;                 // nav.js 换完内容后重算一次

  /* ── 回顶悬浮钮（body 级，跨页有效） ──────────────────────────── */
  var top = document.createElement('button');
  top.type = 'button';
  top.className = 'top-btn';
  top.setAttribute('aria-label', '回到顶部');
  top.textContent = '↑';
  document.body.appendChild(top);
  top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  var topOn = false;
  function syncTop() {
    var show = window.pageYOffset > 700;
    if (show !== topOn) { topOn = show; top.classList.toggle('on', show); }
  }
  window.addEventListener('scroll', syncTop, { passive: true });
  syncTop();

  /* ── 搜索浮层（浮层在 <main> 外面，只初始化一次） ─────────────── */
  var box = document.getElementById('plSearch');
  var input = document.getElementById('plInput');
  var res = document.getElementById('plRes');
  var hint = document.getElementById('plHint');
  var data = null, idx = 0, items = [];
  var T = box ? {
    tip: box.dataset.tip, none: box.dataset.none, fail: box.dataset.fail,
    run: box.dataset.run, hits: box.dataset.hits
  } : {};

  var lastFocus = null;
  var closeTimer = null;

  function openSearch() {
    if (!box) return;
    lastFocus = document.activeElement;
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    box.removeAttribute('hidden');
    void box.offsetWidth;               // 先让 [hidden] 撤销生效，过渡才有起点
    box.classList.add('in');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { input.focus(); }, 20);
    loadIndex();
  }
  function closeSearch() {
    if (!box || box.hasAttribute('hidden')) return;
    box.classList.remove('in');
    closeTimer = setTimeout(function () {
      box.setAttribute('hidden', '');
      closeTimer = null;
    }, reduceMotion ? 0 : 200);
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  KF.closeSearch = closeSearch;                 // nav.js 切页前先关掉

  function loadIndex() {
    if (data) { runSearch(); return; }
    fetch('/search.json').then(function (r) { return r.json(); }).then(function (d) { data = d; runSearch(); })
      .catch(function () { hint.textContent = T.fail || '搜索索引加载失败'; });
  }
  function score(post, q) {
    var s = 0, hits = 0;
    if (post.t.toLowerCase().indexOf(q) > -1) { s += 10; hits += 2; }
    post.g.forEach(function (g) { if (g.toLowerCase().indexOf(q) > -1) { s += 6; hits++; } });
    if (post.c.toLowerCase().indexOf(q) > -1) { s += 3; hits++; }
    var n = post.x.toLowerCase().split(q).length - 1;
    if (n) { s += Math.min(n, 6); hits += n; }
    return { s: s, hits: hits };
  }
  function runSearch() {
    if (!data) return;
    var q = input.value.trim().toLowerCase();
    items = [];
    if (!q) { res.innerHTML = ''; hint.innerHTML = T.tip; return; }
    data.forEach(function (p) {
      var r = score(p, q);
      if (r.s > 0) items.push({ p: p, s: r.s, hits: r.hits });
    });
    items.sort(function (a, b) { return b.s - a.s; });
    items = items.slice(0, 8);
    idx = 0;
    if (!items.length) { res.innerHTML = '<div class="empty">' + (T.none || '没有匹配的文章') + '</div>'; hint.textContent = ''; return; }
    res.innerHTML = items.map(function (it, i) {
      return '<a class="r' + (i === 0 ? ' on' : '') + '" href="' + it.p.u + '" data-i="' + i +
        '" style="--cc:var(--acc);animation-delay:' + Math.min(i, 5) * 18 + 'ms">' +
        '<span class="g">' + it.p.c.charAt(0) + '</span>' +
        '<span><b>' + it.p.t + '</b><small>' + it.p.c + ' · ' + it.p.d + ' · ' + (T.hits || '匹配 {n} 处').replace('{n}', it.hits) + '</small></span>' +
        '<em>↵</em></a>';
    }).join('');
    hint.innerHTML = (T.run || '结果') + ' · ' + items.length + ' · <b>↑↓</b> ' + (T.pick || '选择') + ' · <b>↵</b> ' + (T.open || '打开');
  }
  function moveSel(d) {
    if (!items.length) return;
    idx = (idx + d + items.length) % items.length;
    res.querySelectorAll('.r').forEach(function (el, i) { el.classList.toggle('on', i === idx); });
    var cur = res.querySelector('.r.on');
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  }

  if (box) {
    document.querySelectorAll('#openSearch,.drawer .srch').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); openSearch(); });
    });
    box.querySelectorAll('[data-close]').forEach(function (el) { el.addEventListener('click', closeSearch); });
    input.addEventListener('input', runSearch);
    var panel = box.querySelector('.panel');
    document.addEventListener('keydown', function (e) {
      if (box.hasAttribute('hidden') || e.key !== 'Tab') return;
      var f = panel.querySelectorAll('a[href],button:not([disabled]),input');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') return closeSearch();
      if (e.key === 'ArrowDown') { e.preventDefault(); moveSel(1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); moveSel(-1); }
      if (e.key === 'Enter') {
        var cur = res.querySelector('.r.on');
        if (!cur) return;
        var href = cur.getAttribute('href');
        closeSearch();
        if (KF.go) KF.go(href); else location.href = href;
      }
    });
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
      if (e.key === 'Escape' && !box.hasAttribute('hidden')) closeSearch();
    });
    var q0 = new URLSearchParams(location.search).get('q');
    if (q0 || location.hash === '#search') { openSearch(); if (q0) input.value = q0; }
  }

  /* ── 灯箱容器（body 级，图片靠事件委托，换页后照样能用） ────────── */
  var lb = document.createElement('div');
  lb.className = 'kf-lb';
  lb.hidden = true;
  lb.innerHTML = '<div class="veil"></div><span class="x">✕</span><img alt=""><div class="cap"></div>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.cap');
  function closeLb() { lb.hidden = true; document.body.style.overflow = ''; }
  document.addEventListener('click', function (e) {
    if (!lb.hidden && lb.contains(e.target)) { closeLb(); return; }
    var img = e.target.closest && e.target.closest('.prose img');
    if (!img || img.closest('a') || !img.isConnected) return;
    lbImg.src = img.currentSrc || img.src;
    lbCap.textContent = img.alt || img.getAttribute('title') || '';
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) closeLb(); });

  /* ══════════════════════════════════════════════════════════════
   *  view 生命周期
   * ══════════════════════════════════════════════════════════════ */
  var cleaners = [];
  KF.onViewClean = function (fn) { cleaners.push(fn); };

  /* 页脚的不蒜子计数器在 <main> 外面，切页时不会自己重新数。
     每次导航重挂一次脚本，PV 才和"看了几个页面"对得上（UV 靠它自己的 cookie，不会虚高）。 */
  function refreshBusuanzi() {
    if (!document.getElementById('busuanzi_container_site_pv')) return;
    // 它自己还会注入一个 callback_* 的 JSONP script，先全部清掉再挂，免得越积越多
    document.querySelectorAll('script[src*="busuanzi"]').forEach(function (el) { el.remove(); });
    var s = document.createElement('script');
    s.async = true;
    s.src = '//busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js';
    document.body.appendChild(s);
  }

  /* Clarity 在 SPA 式切页里有个盲区：URL 变了它不认为是新页面。
     每次换完内容给它打个自定义标签，至少能在筛选器 / 录屏里按页面区分。 */
  function tagClarity() {
    if (typeof window.clarity !== 'function') return;
    try {
      window.clarity('set', 'page', location.pathname);
      if (document.title) window.clarity('set', 'title', document.title);
    } catch (e) { /* 脚本没就绪就算了，不影响页面 */ }
  }

  KF.bootView = function (fromNav) {
    for (var i = cleaners.length - 1; i >= 0; i--) {
      try { cleaners[i](); } catch (e) { /* 卸载失败不该拦住新页面 */ }
    }
    cleaners = [];
    bootProse();
    bootReveal();
    bootToc();
    bootAnchors();
    bootShare();
    bootGiscus();
    if (KF.syncProgress) KF.syncProgress();
    syncTop();
    if (fromNav) refreshBusuanzi();
    tagClarity();
  };

  /* ── 正文结构增强：图注 / 宽表格 / 代码块顶栏（幂等，跑两次不会重复包） ── */
  function bootProse() {
    /* 图片自动包 figure + 图注编号 */
    var figNo = 0;
    document.querySelectorAll('.prose img').forEach(function (img) {
      if (img.closest('figure') || img.closest('a')) return;
      var p = img.parentElement;
      if (!p || p.tagName !== 'P' || p.children.length !== 1) return;
      var fig = document.createElement('figure');
      fig.className = 'kf-figure';
      p.parentNode.insertBefore(fig, p);
      fig.appendChild(img);
      p.remove();
    });
    document.querySelectorAll('.prose figure').forEach(function (fig) {
      var img = fig.querySelector('img');
      if (!img) return;
      figNo++;
      var cap = fig.querySelector('figcaption');
      var text = (cap && cap.textContent.trim()) || img.getAttribute('alt') || '';
      if (!cap) {
        if (!text) return;
        cap = document.createElement('figcaption');
        fig.appendChild(cap);
      }
      cap.innerHTML = '<b>图 ' + figNo + '</b> — ' + text.replace(/^图\s*\d+\s*[—:]?\s*/, '');
    });

    /* 宽表格包滚动容器 */
    document.querySelectorAll('.prose table').forEach(function (t) {
      if (t.parentElement && t.parentElement.classList.contains('table-wrap')) return;
      var w = document.createElement('div');
      w.className = 'table-wrap';
      t.parentNode.insertBefore(w, t);
      w.appendChild(t);
    });

    /* 代码块顶栏：语言 / 行数 / 复制 / 长代码折叠 */
    var LANG = {
      cpp: 'C++', c: 'C', h: 'C/C++ Header', python: 'Python', py: 'Python', bash: 'Bash', shell: 'Shell',
      sh: 'Shell', zsh: 'Zsh', xml: 'XML', html: 'HTML', css: 'CSS', js: 'JavaScript', javascript: 'JavaScript',
      ts: 'TypeScript', typescript: 'TypeScript', json: 'JSON', yaml: 'YAML', yml: 'YAML', toml: 'TOML',
      cmake: 'CMake', makefile: 'Makefile', make: 'Makefile', plain: '终端输出', plaintext: '终端输出',
      text: '终端输出', ini: 'INI', gitignore: 'gitignore', java: 'Java', go: 'Go', rust: 'Rust',
      sql: 'SQL', markdown: 'Markdown', md: 'Markdown', diff: 'Diff', mermaid: 'Mermaid', latex: 'LaTeX'
    };

    function copyText(text, el) {
      var old = el.textContent;
      var done = function () { el.textContent = '已复制'; setTimeout(function () { el.textContent = old; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { done(); });
      else {
        var ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) { /* 老浏览器就算了 */ }
        ta.remove(); done();
      }
    }

    document.querySelectorAll('figure.highlight').forEach(function (fig) {
      if (fig.querySelector(':scope > .code-bar')) return;   // 已经加过
      var code = fig.querySelector('.code pre') || fig.querySelector('pre');
      if (!code) return;
      var lang = (fig.className.match(/highlight\s+([\w-]+)/) || [])[1] || '';
      var lines = code.innerText.replace(/\n$/, '').split('\n').length;

      var bar = document.createElement('div');
      bar.className = 'code-bar';
      bar.innerHTML = '<span class="lg">' + (LANG[lang] || lang || 'CODE') + '</span>' +
        '<span class="ln">' + lines + ' 行</span>' +
        '<span class="act"><button type="button" data-copy>复制</button>' +
        (lines > 26 ? '<button type="button" data-fold>展开</button>' : '') + '</span>';
      fig.insertBefore(bar, fig.firstChild);

      var body = document.createElement('div');
      body.className = 'wrap-body';
      while (fig.children.length > 1) body.appendChild(fig.children[1]);
      fig.appendChild(body);

      bar.querySelector('[data-copy]').addEventListener('click', function () {
        copyText(code.innerText, this);
      });

      var fb = bar.querySelector('[data-fold]');
      if (fb) {
        fig.classList.add('folded');
        fb.addEventListener('click', function () {
          var folded = fig.classList.toggle('folded');
          fb.textContent = folded ? '展开' : '收起';
        });
      }
    });
  }

  /* ── 卡片淡入（只对首屏以下） ──────────────────────────────── */
  function bootReveal() {
    if (!('IntersectionObserver' in window) || reduceMotion) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    KF.onViewClean(function () { io.disconnect(); });

    document.querySelectorAll('.post').forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.92) {
        el.classList.add('reveal'); io.observe(el);
      }
    });
    var t = setTimeout(function () {
      document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
    }, 1500);
    KF.onViewClean(function () { clearTimeout(t); });
  }

  /* ── 目录高亮：高亮“读到这里”的那一节 ──────────────────────────
     不用 IntersectionObserver：它只能告诉你标题在不在窗口里，长代码块之间
     那段路一个标题也碰不到，目录就整段灭着。改成按滚动位置取最后一个越过
     阅读线的标题，永远不会没有高亮。 */
  function bootToc() {
    var links = document.querySelectorAll('.toc a[href^="#"]');
    if (!links.length) return;

    var map = {}, list = [];
    links.forEach(function (a) {
      var id;
      try { id = decodeURIComponent(a.getAttribute('href').slice(1)); } catch (e) { return; }
      var h = document.getElementById(id);
      if (!h) return;
      map[id] = a;
      list.push(h);
    });
    if (!list.length) return;

    var cur = null;
    var rail = document.querySelector('.toc .tbody');
    var ticking = false;

    function sync() {
      ticking = false;
      var line = 108;                                  // 吸顶头部 84 + 一点余量
      var active = list[0];
      for (var i = 0; i < list.length; i++) {
        if (list[i].getBoundingClientRect().top > line) break;
        active = list[i];
      }
      // 滚到底了就把最后一节点亮，否则末尾小节可能永远顶不到那条线
      if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4) {
        active = list[list.length - 1];
      }
      var a = map[active.id];
      if (!a || a === cur) return;
      if (cur) cur.classList.remove('on');
      a.classList.add('on');
      cur = a;
      if (rail && rail.scrollHeight > rail.clientHeight) {
        var elTop = a.offsetTop - rail.clientHeight / 2 + a.offsetHeight / 2;
        rail.scrollTo({ top: Math.max(0, elTop), behavior: 'smooth' });
      }
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(sync);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    KF.onViewClean(function () {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    });

    sync();
  }

  /* ── 标题锚点：hover 出 #，点一下复制小节链接 ─────────────────── */
  function bootAnchors() {
    document.querySelectorAll('.prose h2[id], .prose h3[id]').forEach(function (h) {
      if (h.querySelector('.h-anchor')) return;
      var a = document.createElement('a');
      a.className = 'h-anchor';
      a.href = '#' + h.id;
      a.setAttribute('aria-label', '复制这一节的链接');
      a.textContent = '#';
      a.addEventListener('click', function (e) {
        var url = location.origin + location.pathname + '#' + h.id;
        e.preventDefault();
        history.replaceState(history.state, '', '#' + h.id);
        if (navigator.clipboard) navigator.clipboard.writeText(url);
        h.scrollIntoView({ behavior: 'smooth', block: 'start' });
        a.textContent = '✓';
        setTimeout(function () { a.textContent = '#'; }, 1200);
      });
      h.appendChild(a);
    });
  }

  /* ── 分享 + 侧栏回顶 ─────────────────────────────────────────── */
  function bootShare() {
    document.querySelectorAll('[data-share="copy"]').forEach(function (el) {
      el.addEventListener('click', function () {
        var url = el.getAttribute('data-url') || location.href;
        var done = function () {
          el.classList.add('done'); el.textContent = '已复制';
          setTimeout(function () { el.classList.remove('done'); el.textContent = '复制链接'; }, 1500);
        };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done);
        else done();
      });
    });

    var stp = document.querySelector('.side .stp');
    if (stp) {
      stp.addEventListener('click', function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    }
  }

  /* ── giscus 评论：换文章要拆掉重挂，否则评论区停在上一篇 ───────── */
  var giscusTheme = new MutationObserver(function () {
    var f = document.querySelector('iframe.giscus-frame');
    if (!f || !f.contentWindow) return;
    f.contentWindow.postMessage({
      giscus: { setConfig: { theme: root.dataset.theme === 'dark' ? 'dark' : 'light' } }
    }, 'https://giscus.app');
  });
  giscusTheme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  function bootGiscus() {
    var host = document.querySelector('.giscus');
    if (!host) return;
    host.innerHTML = '';                        // 清掉上一篇的 iframe 和 script
    if (!host.dataset.repo) return;

    var script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.setAttribute('data-repo', host.dataset.repo);
    script.setAttribute('data-repo-id', host.dataset.repoId || '');
    script.setAttribute('data-category', host.dataset.category || 'Announcements');
    script.setAttribute('data-category-id', host.dataset.categoryId || '');
    script.setAttribute('data-mapping', host.dataset.mapping || 'pathname');
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'top');
    script.setAttribute('data-lang', root.lang || 'zh-CN');
    script.setAttribute('data-theme', root.dataset.theme === 'dark' ? 'dark' : 'light');
    host.appendChild(script);
  }

  /* 首屏也走一次：直接打开文章页时，目录高亮 / 代码顶栏 / 脚注编号都靠这一次 */
  KF.bootView();
})();
