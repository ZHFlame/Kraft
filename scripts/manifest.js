/* 生成 PWA manifest
 * 名字 / 描述 / 配色都从站点配置和主题配置里取，主题换个站不用再改一份死 JSON。
 * 图标用主题 source/img/ 里自带的几张，换成自己的覆盖同名文件即可。
 */
const ACCENT = { green: '#0f7a4b', vermilion: '#b3402b', indigo: '#2f4fc4', amber: '#9a6414' };

hexo.extend.generator.register('kf_manifest', function () {
  const site = hexo.config;
  const t = hexo.theme.config || {};
  const accent = String(t.accent || 'green');
  const themeColor = ACCENT[accent] || (/^#[0-9a-f]{3,8}$/i.test(accent) ? accent : ACCENT.green);
  const root = site.root || '/';
  const abs = (p) => (root.replace(/\/$/, '') + '/' + String(p).replace(/^\//, ''));

  const manifest = {
    name: site.title || 'Blog',
    short_name: t.logo || site.title || 'Blog',
    description: site.description || t.subtitle || (t.hero && t.hero.note) || '',
    start_url: root,
    scope: root,
    display: 'standalone',
    background_color: (t.seo && t.seo.theme_color_dark) || '#0c0e0f',
    theme_color: themeColor,
    lang: site.language || 'zh-CN',
    icons: [
      { src: abs('/img/icon-192.png'), sizes: '192x192', type: 'image/png' },
      { src: abs('/img/icon-512.png'), sizes: '512x512', type: 'image/png' },
      { src: abs(t.favicon || '/img/favicon.svg'), sizes: 'any', type: 'image/svg+xml' }
    ]
  };

  return {
    path: 'manifest.webmanifest',
    data: JSON.stringify(manifest, null, 2)
  };
});
