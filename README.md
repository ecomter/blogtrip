# Blogtrip · ecomter Material 0.9.0-beta2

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
  sed -e 's|<head>|<head><meta name="robots" content="noindex,follow">|' -e 's|href="\./"|href="../../../"|g' tools.html > "$THEME/tools.html"
  grep '^Version:' "$THEME/style.css"
)
```

复制共享资源时要保留目录层级，例如 `ecomter-material/assets/js/site-ui.js`。最后一步调整独立工具页的返回链接。如果 WordPress 核心文件和公开首页不在同一路径，改用实际首页地址。

## 个人工具单独部署

仓库根目录的 `utilities/` 是独立静态站点内容。五个工具使用和「哈希与加密」相同的 MDUI、字体及配色脚本。工具逻辑和清单独立维护，不随 WordPress 主题打包。静态站直接访问 `utilities/index.html`。WordPress 站点可在仓库根目录运行以下命令，先确认目标目录是自己的工具目录。

```bash
WP=/var/www/html
sh scripts/deploy-utilities.sh "$WP/utilities"
```

部署脚本将共享样式、字体和脚本复制到工具目录，调整资源路径。更新工具或共享资源后重新运行即可。

主题的工具列表读取 WordPress 安装目录下的 `utilities/catalog.json`。未部署时仍可使用原来的哈希与加密工具。更新工具后刷新 `/?em_tools=list`，如有整页缓存请清理。WordPress 详情页使用 `/?em_tools=path` 等地址，保留站点导航和「独立打开」。静态页面可用 `utilities/index.html#path`、`#guid`、`#count`、`#windows` 和 `#unicode` 直达相应功能。

Windows 版本查询支持完整构建号、基础构建号、版本和 KB 编号。运行 `python3 scripts/update-windows.py` 从 Microsoft Learn 更新本地版本库，再运行上面的部署命令。查询时仅加载本站的 `windows-data.js`，输入内容不会发往微软。未匹配完整修订号时只显示基础版本。

## 工具 SEO 和全站地图

- WordPress 以 `/?em_tools=list` 和每个工具的 `/?em_tools=工具标识` 作为搜索入口。新工具在 `utilities/catalog.json` 里填写 `seo_title`、`summary` 和 `guide`（第一项为小标题，随后为示例和说明）。部署清单后自动更新详情页、内链和地图。WordPress 部署脚本为独立 HTML 副本添加 `noindex,follow`，请勿在 robots.txt 屏蔽这些资源。
- WordPress 原生地图包含文章、页面、分类等。主题新增 `blogtrip` 子地图，覆盖文章列表和工具。启用固定链接的站点通常使用 `/wp-sitemap.xml`，普通链接使用 `/?sitemap=index`。实际入口以站点 `/robots.txt` 中的 Sitemap 行为准。可运行 `wp eval 'echo get_sitemap_url("index");'` 核对。
- 确认「设置 → 阅读」允许搜索引擎索引，站点首页地址为正式域名。让服务器将 `/robots.txt` 交给 WordPress。普通链接站点若该路径返回 404，可将其内部改写到 `/index.php?robots=1`。已有实体 robots.txt 时保留原规则，补上正式域名的绝对 Sitemap 地址。不要将仓库静态站的 robots.txt 直接覆盖到 WordPress。
- 发布后清理页面和 CDN 缓存，确认不同 `em_tools` 参数没有共用缓存。检查 XML 子地图、每个工具的标题和 canonical，再将正式站的地图索引提交给搜索平台。若 SEO 插件关闭原生地图或接管元数据，需要在插件中核对自定义入口是否被收录。
- 将首页项目名保留为 `eComBox` 并部署 `utilities/ecombox.json` 后，主题会生成项目介绍页 `/?em_project=ecombox`。首页项目标题、站内搜索、XML 地图直接链接该页。内容从 JSON 读取，更新功能或下载地址后需重新部署。站内搜索选择「全部内容」时同时检索文章、工具与项目，指定文章分类后仅查该分类。
- 独立静态站可运行 `python3 scripts/static-sitemap.py https://你的正式域名 ../static-seo`。使用单独的输出目录，脚本会写入首页、工具页面、项目介绍、共享资源、sitemap.xml 和 robots.txt。把输出目录内容部署到静态站根目录，保留已有站长验证文件。静态工具地址形如 `/utilities/guid.html`，旧的 `#guid` 链接会跳转到独立文档。WordPress 部署跳过此步骤。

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

## 0.9.0 Beta 2 使用说明

- 文章中使用 Gutenberg「脚注」。点击正文上标打开浮窗，按 Esc 或点空白处关闭。浏览器不支持 Popover API 时保留原脚注跳转。
- 目录按二级标题分组，三级标题作为子章节。点右侧箭头折叠或展开，点标题跳转。在「文章」标题旁点击「按时间浏览」（手机上为日历图标），可按年份和月份浏览，数字为公开发布的文章数。
- 按 / 打开搜索，输入关键词并选择分类。用 ↑、↓ 在输入框和预览结果之间移动，回车打开选中项。在输入框直接回车查看完整结果。
- 在 WordPress 后台「链接」中填写名称、地址、描述与链接分类，图标填在「高级」的图像地址中（HTTPS）。未设置或加载失败时显示首字。右侧「友链卡片」可选图标形状和十六进制点缀色，留空按域名自动配色。多分类链接会出现在每个对应分组中。
- 编辑器沿用前台的正文宽度、标题标记、引用、图片、表格和代码块样式。访客的个性化主题色和字号只作用于前台。

## 0.9.0 Beta 1 交互检查

- 在「个性化」里点击明暗模式，依次切换跟随系统、浅色、深色和纯黑。刷新后检查颜色与选择是否一致。
- 打开包含多张普通图片的文章。点开图片后可左右滑动切图、向下滑动关闭，也可用方向键切图、Esc 退出。放大后滑动或按方向键平移，还原后继续切图。启用 WordPress 原生灯箱的区块仍由原生灯箱处理。
- 反复展开和收起侧栏，从文章卡片进入正文，再从目录切换章节。开启系统「减少动态效果」后，检查这些操作是否直接完成。

## 0.8.6 加载策略

- 公开文章在鼠标悬停或键盘聚焦后预取。匿名页面在内存中最多缓存 4 篇、最长 30 秒。登录状态、自定义预览、受密码保护的文章和禁止缓存的响应不会进入该缓存。
- 首页只加载导航逻辑，文章阅读脚本按需加载。正文首图由 WordPress 决定优先级，后续未设置加载策略的图片使用原生懒加载。
- 部署时保留 `assets/fonts/reading/blogtrip-ui.woff2` 及原字体分片。子集已随仓库提供。需要重新生成时，安装 Python 的 `fonttools` 和 `brotli`，从 [Adobe 官方仓库](https://github.com/adobe-fonts/source-han-sans/tree/release/Variable/TTF/Subset) 下载 `SourceHanSansCN-VF.ttf`，执行 `python scripts/subset-ui.py /path/to/SourceHanSansCN-VF.ttf`。字体授权见同目录的 `SourceHanSans-LICENSE.txt`。
