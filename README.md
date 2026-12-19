# Blogtrip · ecomter Material 0.8.8

个人站点部署笔记。WordPress 主题在 `wordpress/ecomter-material/`，与根目录的静态首页共用 `assets/`、`lib/` 和 MDUI。线上只更新主题目录，保留 WordPress 根目录的 `index.php`、配置和上传文件。

## 直接部署到 WordPress

适用于 Linux、WordPress 6.3+、PHP 8.0+，以下假设使用默认的 `wp-content/themes/` 路径。首次部署先把仓库克隆到网站目录之外。

```bash
git clone --branch master https://github.com/ecomter/blogtrip.git
cd blogtrip
```

后续更新在仓库根目录执行 `git pull --ff-only origin master`。先确认当前分支是 `master`，有本地修改时先检查 `git status`。

将下面的 `WP` 改为包含 `wp-config.php` 的站点根目录。使用对主题目录有写权限的账号执行。已有主题会先备份到用户目录，记下输出的备份路径。

```bash
(
  set -eu
  WP=/var/www/html
  test -f "$WP/wp-config.php"
  test -d "$WP/wp-content/themes"
  test -f wordpress/ecomter-material/style.css
  THEME="$WP/wp-content/themes/ecomter-material"
  if [ -d "$THEME" ]; then
    BACKUP="$HOME/blogtrip-backups/$(date +%Y%m%d-%H%M%S)"
    mkdir -p "$BACKUP"
    cp -a "$THEME" "$BACKUP/"
    echo "$BACKUP/ecomter-material"
  fi
  mkdir -p "$THEME/mdui"
  cp -R wordpress/ecomter-material/. "$THEME/"
  cp -R assets lib "$THEME/"
  cp mdui/mdui.css mdui/mdui.global.js mdui/LICENSE "$THEME/mdui/"
  sed 's|href="\./"|href="../../../"|g' tools.html > "$THEME/tools.html"
  grep '^Version:' "$THEME/style.css"
)
```

复制共享资源时要保留目录层级，例如 `ecomter-material/assets/js/site-ui.js`。最后一步调整独立工具页的返回链接。如果 WordPress 核心文件和公开首页不在同一路径，改用实际首页地址。

## 首次启用

1. 后台进入「外观 → 主题」，启用 **ecomter Material**。已启用的站点更新文件后直接清缓存。
2. 「设置 → 阅读」选择「您的最新文章」。主题自动渲染个人首页，文章列表入口为 `/?em_archive=1`。
3. 在「设置 → 常规」检查站点名称、副标题和两个站点地址。使用 HTTPS，确保分享链接和二维码指向正式域名。
4. 按需发布别名为 `about` 和 `friends` 的顶级页面，导航会自动显示「关于」和「友链」。友链条目在后台「链接」中维护。

## 主题控制台

用具备编辑主题选项权限的账号打开「外观 → 主题控制台」，也可以从「外观 → 自定义」进入。作者账号只能使用文章编辑工具。

- 在「个人资料」中修改昵称、头像、签名和首页介绍。头像留空时使用站点图标。
- 项目、社交链接和导航支持逐项添加、移动、删除。导航内置标识有 `center`（首页）、`articles`（文章）、`tools`（工具）、`friends`（友链）、`about`（关于），外部链接填写完整 HTTPS 地址。
- 「导航与磁贴」可设置磁贴默认可见性、轮换间隔和固定寄语。「访客默认外观」可设主题色、字体与动效。访客已有的个人选择优先。
- 「分享海报」可调整署名、强调色、二维码提示和封面。「搜索与社交摘要」管理首页标题、描述及默认分享图片。已有 SEO 插件接管元数据时，请同时检查插件设置。
- 在控制台分区列表底部导出 JSON 备份。导入和恢复默认值先修改预览，检查桌面和手机效果后点「发布」。备份包含图片地址，不含媒体文件、文章或访客数据。

主题代码在 `wordpress/ecomter-material/`，调色板和一言接口在 `assets/js/site-config.js`。修改 CSS 或 JS 后同步更新 `style.css` 的 `Version`，以刷新资源缓存。

## 上线检查和回滚

- 清理页面缓存和 CDN 缓存，用无痕窗口打开首页、文章列表、文章详情和 `/?em_tools=list`。如果这些地址返回相同内容，检查缓存是否忽略了查询参数。
- 访问 `/?em_tools=hash`，检查嵌入工具和独立页返回链接。遇到空白或图标缺失，先在浏览器网络面板查 `tools.html`、`mdui/`、`assets/` 是否返回 404。
- 手机打开抽屉，切换磁贴和深浅色，展开文章底部的分享摘要图。桌面收起再展开侧栏，刷新确认状态保留。收藏只保存在当前浏览器。
- 需要回滚时，先切到备用主题，把当前 `ecomter-material` 目录移到站点外，再将备份目录完整复制回 `wp-content/themes/ecomter-material`。重新启用并清缓存。主题目录备份不包含数据库和媒体库。

## 0.8.6 加载策略

- 公开文章在鼠标悬停或键盘聚焦后预取。匿名页面在内存中最多缓存 4 篇、最长 30 秒。登录状态、自定义预览、受密码保护的文章和禁止缓存的响应不会进入该缓存。
- 首页只加载导航逻辑，文章阅读脚本按需加载。正文首图由 WordPress 决定优先级，后续未设置加载策略的图片使用原生懒加载。
- 部署时保留 `assets/fonts/reading/blogtrip-ui.woff2` 及原字体分片。子集已随仓库提供。需要重新生成时，安装 Python 的 `fonttools` 和 `brotli`，从 [Adobe 官方仓库](https://github.com/adobe-fonts/source-han-sans/tree/release/Variable/TTF/Subset) 下载 `SourceHanSansCN-VF.ttf`，执行 `python scripts/subset-ui.py /path/to/SourceHanSansCN-VF.ttf`。字体授权见同目录的 `SourceHanSans-LICENSE.txt`。
