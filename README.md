# Kraft

> 纸感 × 工程台 —— 为技术笔记写的 Hexo 主题。

演示站：<https://www.fxdev.cn> · 许可：[Apache-2.0](LICENSE)

| | 浅色 | 深色 |
| --- | --- | --- |
| **首页** | ![首页 · 浅色](docs/preview-home-light.jpg) | ![首页 · 深色](docs/preview-home-dark.jpg) |
| **文章页** | ![文章页 · 浅色](docs/preview-post-light.jpg) | ![文章页 · 深色](docs/preview-post-dark.jpg) |

没有封面图也能好看：视觉信息来自**排版、分类色、编号、等宽标签和材质**，而不是一张大图。
默认全静态、无构建步骤、无运行时依赖（唯一的第三方资源 KaTeX 也已自托管）。

- 明暗双主题（跟随系统，可手动切换并记忆）
- 正文放在一张纸面上（`.paper`），和背景分层；700px 正文测宽，暗色下有独立的纸面色
- 5 个外观参数：`scheme / accent / radius / density / deco`
- 首页：大 Hero（头像 + 标签一行）+ 分类快入口 + **代码构成面板**（自动统计文章里的代码语言占比）
- 站内切页不刷新（`fast_nav`）：只换 `<main>`，头部 / 搜索浮层 / 页脚 / 进度条都留着；顺带同步 title、canonical、OG、JSON-LD 和导航高亮，鼠标划过就预取
- 翻页时只动「小标题 / 列表 / 页码」三块，交叉淡入并停在列表开头，Hero 不动；跨页时整页交叉淡入。不支持 View Transition / 禁用动效时直接替换，出错或 JS 失效则照常整页跳转
- 文章页：`§01` 编号标题、图片灯箱、代码块顶栏（语言 / 行数 / 复制 / 长代码折叠）、标题锚点、阅读进度、上下篇、许可行
- 移动端有折叠目录和回顶按钮（侧栏在窄屏隐藏后仍然能导航）
- 文章页右侧栏：目录（自动定位层级、滚动高亮）+ 速览（发布/更新/分类/字数/阅读/代码量）+ 相关阅读（按分类与标签打分）+ 回到顶部
- 关于等单页：同样是「纸面 + 右栏」，右栏自动生成速览（文章/字数/代码/最近更新）、联系（`social` + RSS）、常写（标签前 4 个）
- 归档 / 分类 / 关于 / 404 / 标签页（404 由主题自己生成，带 `noindex`）
- SEO：canonical、Open Graph / Twitter Card、JSON-LD（BlogPosting / WebSite / BreadcrumbList）、atom.xml
- 分享（复制链接 / X / 微博）、giscus 评论、编辑本页、内容过期提醒
- 搜索：`⌘K` 浮层，构建时生成 `search.json`，前端本地过滤（不引第三方搜索）
- 移动端：玻璃抽屉、单列卡片、表格与公式横向滚动
- 无外部 CDN：KaTeX 样式与字体随主题分发，只在实际含公式的页面加载
- 默认零外部请求：`hero.avatar` 留空、`analytics` 全关时不发起任何第三方请求
- 可访问性：跳转正文链接、`aria-current`、焦点环、抽屉 / 搜索的焦点困住、屏幕阅读器播报
- 打印样式：去掉导航和侧栏，外链打印成 URL

## 安装

```bash
cd your-hexo-site
git clone git@github.com:ZHFlame/Kraft.git themes/kraft
```

## 启用

```yaml
# _config.yml
theme: kraft
```

回滚：把 `theme` 改回原主题即可，主题不改任何站点数据。

## 配置

主题内置默认值在 `themes/kraft/_config.yml`；站点侧用 `_config.kraft.yml` 覆盖（优先级更高）。

| 键 | 取值 | 说明 |
| --- | --- | --- |
| `scheme` | `light` / `dark` / `auto` | 默认明暗。抽屉里可切，`localStorage` 记忆 |
| `accent` | `green` / `vermilion` / `indigo` / `amber` / `"#0f7a4b"` | 强调色。明暗各有一档（`green` = `#0f7a4b` / `#5ee08a`） |
| `radius` | `sm` / `md` / `lg` | 圆角档 |
| `density` | `comfy` / `tight` | 间距密度 |
| `deco` | `low` / `mid` / `high` | 装饰档：网格底、光斑、轨道、渐变边、水印 |
| `fast_nav` | 布尔 | 站内切页不刷新（默认开）。设 `false` 就退回普通整页跳转 |
| `logo` | 2 个字符 | 左上角字标 |
| `favicon` | 路径 | 默认 `/img/favicon.svg` |
| `favicon_png` / `apple_touch_icon` | 路径 | 可选，给老浏览器和 iOS 用 |
| `manifest` | 路径 | 可选，PWA 清单 |
| `social` | `名称: 链接` | 页脚右侧的链接 |
| `seo.image` | 路径 | `og:image`，默认 `/img/og.png`（1200×630） |
| `seo.twitter` | `@name` | twitter:site |
| `seo.structured_data` | 布尔 | JSON-LD 开关 |
| `seo.theme_color_light/dark` | 颜色 | 浏览器地址栏配色 |
| `subtitle` | 文本 | 字标下方的小字 |
| `menu` | `名称: 路径` | 导航项，和 `is_current` 联动高亮 |
| `hero.avatar` | URL / 路径 | 头像，留空则不显示（默认空） |
| `hero.avatar_size` | 数字 | 显示尺寸（px），需与 CSS 里 `.ava-wrap` 一致，默认 72 |
| `hero.avatar_alt` | 文本 | 头像的替代文字 |
| `hero.kicker` | 文本 | Hero 上方那枚小标签 |
| `hero.title` | HTML | 支持 `<br>` 与 `<em>`（`<em>` 会染成强调色） |
| `hero.note` | 文本 | 一句话自我介绍，留空则整行不显示 |
| `hero.panel` | `code` / `none` | 右侧面板。`code` = 自动统计代码构成；`none` = Hero 单列 |
| `home.layout` | `cards` / `list` | 首页列表形态（当前实现 `cards`） |
| `home.card_tags` | 数字 | 卡片脚注最多显示几个标签 |
| `home.lead` | `true` / `false` | 第一张卡横跨两列（注意：奇数张会落单） |
| `category_colors` | `分类名: hex` | 分类配色，未配置的按内置调色盘轮转 |
| `post.toc` | 布尔 | 是否显示目录 |
| `post.toc_number` | 布尔 | 目录是否带编号 |
| `post.toc_depth` | `1`–`4` | 目录深度。笔记类建议 `2`；层级从正文里最浅的标题算起，全用 `###` 写也能出目录 |
| `post.progress` | 布尔 | 顶部阅读进度条 |
| `post.prev_next` | 布尔 | 上下篇 |
| `post.license` | 文本 | 文末许可行；留空则不显示 |
| `post.share` | 布尔 | 文末分享（复制链接 / X / 微博） |
| `post.edit_url` | URL | 「编辑本页」的前缀，如 `https://github.com/me/blog/edit/main/` |
| `post.outdated_days` | 数字 | 超过多少天在文首提示内容可能过时，`0` 关闭 |
| `post.comments` | 布尔 | 文章页是否显示评论 |
| `comments.giscus.*` | — | `repo / repo_id / category / category_id / mapping`，填了才会加载 |
| `analytics.busuanzi` | 布尔 | 页脚 PV（不蒜子）；开启会引入外部请求，默认关 |
| `analytics.clarity` | 项目 ID | Microsoft Clarity 会话录屏 / 热图；留空不加载 |
| `pagination.style` | `numbers` | 分页样式 |
| `footer.since` | 年份 | 页脚起始年 |
| `footer.beian` | 文本 | 备案号；留空则不显示 |

## 内容约定

- **分类**：每篇必须有一个（`categories`）。它决定卡片色点、归档色点、URL 段。
- **标签**：可选，建议 2–4 个。出现在卡片脚注和文章底部。
- **不需要封面图**：`cover` / `top_img` 会被忽略。
- **正文标题层级统一**：文章标题本身是 h1，正文建议从 `##` 开始；若整篇都从 `###` 写，目录也会自动以它作为第一层。
- **不要手工编号**（`1.`、`一、`），`§` 序号由 CSS 自动生成。
- **图片**：写 `![描述](url)`，描述会自动变成图注「图 N — 描述」；没有描述就不加图注。
- **公式**：行内 `$x_k$`、块级 `$$...$$`。构建期会顺手修掉常见笔误（内侧空格、跨行单 `$`、全角 `～×≤≥`）。
- **提示块 / 折叠 / 标签**：
  ```
  {% note tip 小标题 %}正文支持 markdown{% endnote %}   类型：info / tip / warn / danger
  {% fold 点开看细节 %}折叠内容{% endfold %}
  {% label v0.2 %}
  ```
- **单篇开关**（front-matter）：`toc: false` 关目录、`comments: false` 关评论、
  `sticky: 10` 置顶（由 `hexo-generator-index` 支持）、`noindex: true` 不进搜索引擎。

## 目录结构

```
themes/kraft/
├── _config.yml            默认配置
├── layout/
│   ├── layout.ejs         全局骨架
│   ├── index.ejs          首页
│   ├── post.ejs           文章
│   ├── page.ejs           关于 / 分类总览 / 标签（按 page.type 分发）
│   ├── archive.ejs        归档
│   ├── category.ejs       单分类
│   ├── tag.ejs            单标签
│   ├── 404.ejs
│   └── _partial/          head / header / footer / hero / card / pagination / search
├── scripts/
│   ├── helpers.js         分类色、摘要、字数、阅读时长、代码统计
│   ├── search.js          生成 search.json
│   ├── katex.js           去掉外链、按需注入自托管 KaTeX
│   ├── emphasis.js        中文加粗修复
│   ├── math.js            公式写法规范化
│   ├── manifest.js        生成 PWA manifest（从站点 / 主题配置取值）
│   └── images.js          图片懒加载
└── source/
    ├── css/main.css       唯一样式表（token → 组件 → 装饰层 → 窄屏覆盖）
    ├── js/app.js          明暗 / 抽屉 / 进度 / 目录 / 搜索 / 灯箱 / 代码顶栏 / 锚点 / 回顶 / 评论
    ├── js/nav.js          无刷新切页（换 <main> + View Transition + 预取）
    ├── img/               favicon（svg+png）、apple-touch-icon、og.png、PWA 图标（占位图，换成自己的）
    ├── languages/         zh-CN / en
    └── vendor/katex/      自托管 KaTeX（CSS + 60 个字体，MIT，见其 LICENSE）
```

## 定制

改配色改 `category_colors` + `accent`；改字体改 `main.css` 顶部的 `--sans` / `--mono` / `--serif`；
改圆角与间距改 `[data-radius]` / `[data-density]` 两组变量。**不要在组件里写死颜色和圆角**——
所有视觉参数都应该走 token，否则切档会花。

## 已知限制

- `home.layout: list` 尚未实现（卡片已够用，需要时再加）。
- 中文里 `**粗体**` 后紧跟汉字会失效，主题已在构建期修正；但 `` `**x**` `` 这种写在反引号里的星号会原样保留（符合预期）。
- 装饰档 `high` 会开渐变与光斑，低配设备可降到 `mid`。
- 评论只做了 giscus（GitHub Discussions）；要别的系统得自己接。
- PWA 只给了 manifest 和图标，没有 service worker（不做离线缓存，避免更新不生效）。
- 文章页的锚点复制用 `navigator.clipboard`，非 HTTPS 下会静默失败（地址栏仍会更新）。
- 统计：不蒜子在每次切页时重挂脚本，PV 与页面浏览对齐；Clarity 拿不到「新页面」事件，
  主题只给它打 `page` / `title` 自定义标签，可按页面筛选录屏，但它的 Page views 会少于实际浏览。
- 头像用外链时，图挂了会显示绿色字标兜底；想稳一点就放 `source/img/` 用本地文件。
- `source/img/` 里是演示站的占位图标（字标 Fx），换成自己的覆盖同名文件即可。

## 许可

[Apache License 2.0](LICENSE)，Copyright 2026 Ethan.Li。

主题里自托管的 KaTeX（`source/vendor/katex/`）来自 [KaTeX](https://katex.org/) 项目，
按 MIT 许可分发，原许可文本保留在同目录的 `LICENSE` 里。更多第三方说明见 [NOTICE](NOTICE)。
