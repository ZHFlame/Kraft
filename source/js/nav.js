/* Kraft · nav.js — 无刷新切页
 *
 * 换的是 <main>：正文、卡片、分页、侧栏都在这块里，换完调 KF.bootView() 重新初始化。
 * 顺带同步 document.title、canonical、OG/Twitter、JSON-LD、导航高亮。
 * header / 搜索浮层 / footer / 进度条在 <main> 外面，属于 app.js 的 once 生命周期，跨页有效。
 *
 * 任何一步出错都退回整页跳转 —— 最差情况等于没装这个文件。
 */
(function () {
  'use strict';

  var KF = window.KF;
  if (!KF || !window.fetch || !window.DOMParser || !history.pushState) return;

  var MAIN = document.getElementById('main');
  if (!MAIN) return;

  var root = document.documentElement;
  var REDUCE = KF.REDUCE;
  var CAN_VT = typeof document.startViewTransition === 'function' && !REDUCE;
  var OFFSET = 84;                          // 吸顶头部 + 一点留白
  var cache = Object.create(null);          // path -> 解析结果
  var pending = Object.create(null);        // path -> 进行中的 Promise（去重）
  var token = 0;                            // 每次导航 +1，旧的结果直接丢掉
  var rendered = location.pathname + location.search;   // #main 里现在装的是哪一页

  try { history.scrollRestoration = 'manual'; } catch (e) { /* 老浏览器就当没这行 */ }

  /* ── 地址处理 ────────────────────────────────────────────────── */
  function pathOf(href) {
    try {
      var u = new URL(href, location.href);
      return u.origin === location.origin ? u.pathname : null;
    } catch (e) { return null; }
  }

  function here() { return location.pathname + location.search; }

  /* ── 抓取与解析 ──────────────────────────────────────────────── */
  var HEADMAP = [
    ['link[rel="canonical"]', 'href'],
    ['meta[name="description"]', 'content'],
    ['meta[property="og:title"]', 'content'],
    ['meta[property="og:description"]', 'content'],
    ['meta[property="og:url"]', 'content'],
    ['meta[property="og:type"]', 'content'],
    ['meta[name="twitter:title"]', 'content'],
    ['meta[name="twitter:description"]', 'content'],
    ['meta[name="twitter:url"]', 'content']
  ];

  function parse(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var main = doc.getElementById('main');
    if (!main) throw new Error('目标页没有 #main');

    var meta = {};
    HEADMAP.forEach(function (pair) {
      var el = doc.querySelector('head ' + pair[0]);
      if (el) meta[pair[0]] = el.getAttribute(pair[1]);
    });

    return {
      html: main.innerHTML,
      css: Array.prototype.map.call(
        doc.querySelectorAll('head link[rel="stylesheet"][href]'),
        function (l) { return l.getAttribute('href'); }
      ),
      title: doc.title,
      meta: meta,
      ld: Array.prototype.map.call(
        doc.querySelectorAll('head script[type="application/ld+json"]'),
        function (s) { return s.textContent; }
      ),
      /* 卡片页：有 .posts 和分页条，用来判断这次切换要不要停在列表顶部 */
      cards: !!doc.querySelector('.posts') && !!doc.querySelector('.pg1')
    };
  }

  function load(path) {
    if (cache[path]) return Promise.resolve(cache[path]);
    if (pending[path]) return pending[path];

    var p = fetch(path, { credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      })
      .then(function (html) {
        cache[path] = parse(html);
        delete pending[path];
        return cache[path];
      });

    pending[path] = p;
    p.catch(function () { delete pending[path]; });
    return p;
  }

  /* ── 换完 main 之后要同步的东西 ─────────────────────────────── */
  function applyHead(d) {
    if (d.title) document.title = d.title;

    HEADMAP.forEach(function (pair) {
      var v = d.meta[pair[0]];
      if (v == null) return;
      var el = document.head.querySelector(pair[0]);
      if (el) el.setAttribute(pair[1], v);
    });

    /* 某些页会多带一张样式表（例如含公式的页面才有 KaTeX）。
       少了就补上；多了不删 —— 多一张 CSS 不影响当前页，删了反而可能闪。 */
    d.css.forEach(function (href) {
      var have = Array.prototype.some.call(
        document.head.querySelectorAll('link[rel="stylesheet"]'),
        function (l) { return l.getAttribute('href') === href; }
      );
      if (have) return;
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    });

    if (d.ld.length) {
      document.head.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) { s.remove(); });
      d.ld.forEach(function (json) {
        var s = document.createElement('script');
        s.type = 'application/ld+json';
        s.textContent = json;
        document.head.appendChild(s);
      });
    }
  }

  function syncMenu(path) {
    document.querySelectorAll('header.head nav a[href], .drawer a.row[href]').forEach(function (a) {
      var p = pathOf(a.getAttribute('href'));
      if (!p) return;
      var on = p === '/'
        ? (path === '/' || path.indexOf('/page/') === 0)
        : (path === p || path.indexOf(p) === 0);
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  /* ── 滚动位置 ────────────────────────────────────────────────── */
  function listTop() {
    var h = document.querySelector('.sec-h');
    if (!h) return 0;
    return Math.max(0, h.getBoundingClientRect().top + window.pageYOffset - OFFSET);
  }

  function saveScroll() {
    try {
      history.replaceState(
        Object.assign({}, history.state, { kfScroll: Math.round(window.pageYOffset) }), ''
      );
    } catch (e) { /* 某些环境禁止改 state，忽略 */ }
  }

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: REDUCE ? 'auto' : 'smooth' });
  }

  function focusMain() {
    var h = MAIN.querySelector('h1');
    if (!h) return;
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); }
  }

  function announce(d, cardMode) {
    if (!KF.say) return;
    if (cardMode) {
      var on = document.querySelector('.pg1 a.on');
      if (on) {
        var total = document.querySelectorAll('.pg1 a:not(.nav)').length;
        KF.say('第 ' + on.textContent.trim() + ' 页，共 ' + total + ' 页');
        return;
      }
    }
    KF.say(d.title);
  }

  /* ── 落地：换内容 ────────────────────────────────────────────── */
  function commit(d, path, opts, id) {
    var cardMode = !!document.querySelector('.posts') && d.cards;
    var target = typeof opts.restore === 'number' ? opts.restore : (cardMode ? listTop() : 0);

    if (opts.push) {
      /* 先定位再换内容：截图时新旧两帧在同一位置，不会看着跳一下 */
      window.scrollTo(0, target);
      try { history.pushState({ kfScroll: Math.round(target) }, '', path); } catch (e) { /* 忽略 */ }
    }

    var done = false;
    var run = function () {
      if (done || id !== token) return;
      done = true;

      applyHead(d);
      MAIN.innerHTML = d.html;
      rendered = path;
      syncMenu(path);
      KF.bootView(true);          // true = 这次是切页，需要处理只在首屏跑的活（如计数器）

      if (!opts.push) window.scrollTo(0, target);   // 后退：换完再定位，才不会被截断
      saveScroll();
      if (KF.closeDrawer) KF.closeDrawer();
      announce(d, cardMode);
      focusMain();
      root.classList.remove('kf-busy');
    };

    if (CAN_VT && opts.push) {
      root.dataset.vt = cardMode ? 'cards' : '';
      var finish = function () { delete root.dataset.vt; };
      try {
        var t = document.startViewTransition(run);
        if (t && t.finished) t.finished.then(finish, finish);
        else setTimeout(finish, 800);
        setTimeout(run, 320);                    // 后台标签等拿不到渲染帧时兜底
        return;
      } catch (e) {
        finish();                                // 浏览器拒绝就退回直接替换
      }
    }
    run();
  }

  /* ── 导航入口 ────────────────────────────────────────────────── */
  function go(path, opts) {
    opts = opts || {};
    var id = ++token;

    if (opts.push) saveScroll();
    root.classList.add('kf-busy');

    load(path).then(function (d) {
      if (id !== token) return;                  // 被后来的一次点击接管了
      commit(d, path, opts, id);
    }, function () {
      if (id !== token) return;
      location.href = path;                      // 拿不到就整页跳
    });
  }

  KF.go = function (href) {
    var p = pathOf(href);
    if (!p) { location.href = href; return; }
    go(p, { push: true });
  };

  /* ── 点击拦截 ────────────────────────────────────────────────── */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;

    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) === '#') return;    // 页内锚点交给浏览器

    var u;
    try { u = new URL(raw, location.href); } catch (err) { return; }
    if (u.origin !== location.origin) return;
    if (u.hash) return;                          // 带 # 的也交给浏览器，省得自己处理滚动锚定

    e.preventDefault();
    if (KF.closeSearch) KF.closeSearch();
    if (KF.closeDrawer) KF.closeDrawer();
    if (u.pathname === location.pathname && !u.search) { scrollTop(); return; }

    go(u.pathname + u.search, { push: true });
  });

  /* ── 前进 / 后退 ─────────────────────────────────────────────── */
  window.addEventListener('popstate', function (e) {
    if (here() === rendered) {                   // 只是 #hash 变了一下，正文不用重抓
      scrollToHash();
      return;
    }
    var st = e.state || {};
    token++;                                     // 让还没落地的导航作废
    root.classList.remove('kf-busy');
    go(here(), { push: false, restore: typeof st.kfScroll === 'number' ? st.kfScroll : 0 });
  });

  /* ── 页内锚点 ────────────────────────────────────────────────
     scrollRestoration 设成 manual 之后，同文档的 #hash 跳转浏览器不再自己滚
     （它把这步算作历史滚动恢复），所以得补一下。.prose h2/h3 有
     scroll-margin-top:84px，scrollIntoView 正好停在吸顶头部下面。 */
  function hashTarget() {
    var h = location.hash;
    if (!h || h.length < 2) return null;
    var raw = h.slice(1), id = raw;
    try { id = decodeURIComponent(raw); } catch (e) { /* 保持原样 */ }
    return document.getElementById(id) || document.getElementById(raw);
  }

  function scrollToHash() {
    var el = hashTarget();
    if (!el) return;
    el.scrollIntoView({ block: 'start' });
  }

  window.addEventListener('hashchange', scrollToHash);

  /* ── 预取：鼠标划过 / 键盘聚焦 / 手指按下，都先抓下来 ──────────── */
  var warmTimer = null, warmPath = null;

  function warm(a) {
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) === '#') return;

    var u;
    try { u = new URL(raw, location.href); } catch (e) { return; }
    if (u.origin !== location.origin || u.hash) return;

    var path = u.pathname + u.search;
    if (path === here() || cache[path] || pending[path] || path === warmPath) return;

    warmPath = path;
    clearTimeout(warmTimer);
    warmTimer = setTimeout(function () { load(path).catch(function () { /* 预取失败不吭声 */ }); }, 60);
  }

  function fromEvent(e) {
    return e.target && e.target.closest ? e.target.closest('a[href]') : null;
  }

  document.addEventListener('mouseover', function (e) { warm(fromEvent(e)); });
  document.addEventListener('focusin', function (e) { warm(fromEvent(e)); });
  document.addEventListener('touchstart', function (e) { warm(fromEvent(e)); }, { passive: true });

  /* 给调试和测试留的把手 */
  KF.nav = { go: go, load: load, cache: cache };
})();
