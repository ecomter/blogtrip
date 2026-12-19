# Blogtrip · ecomter Material 0.8.0

个人站点部署笔记。WordPress 主题在 `wordpress/ecomter-material/`，与根目录的静态首页共用 `assets/`、`lib/` 和 MDUI。线上只更新主题目录，保留 WordPress 根目录的 `index.php`、配置和上传文件。

## 直接部署到 WordPress

适用于 Linux、WordPress 6.3+、PHP 8.0+，以下假设使用默认的 `wp-content/themes/` 路径。首次部署先把仓库克隆到网站目录之外。

```bash
git clone --branch master https://github.com/ecomter/blogtrip.git
cd blogtrip
```

后续更新在仓库根目录执行 `git pull --ff-only origin master`。先确认当前分支是 `master`，有本地修改时先检查 `git status`。需要固定到本次版本时，可在提交历史中找到 0.8.0 对应的提交。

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

## 常改的位置

| 内容 | 仓库文件 |
| --- | --- |
| 首页介绍、项目和 GitHub 链接 | `wordpress/ecomter-material/front-page.php` |
| 侧栏昵称、导航、个性化面板 | `wordpress/ecomter-material/header.php` |
| 版权、联系邮箱和社交链接 | `wordpress/ecomter-material/footer.php` |
| 动效、抽屉、收藏和动态磁贴 | `wordpress/ecomter-material/navigation.js`、`style.css` |
| 主题色候选和一言接口 | `assets/js/site-config.js` |

修改在仓库里做，再同步到站点。直接改线上主题文件，下次部署会覆盖同名文件。更新 CSS 或 JS 时同步修改主题 `style.css` 头部的 `Version`，WordPress 会用它生成资源版本参数。

## 上线检查和回滚

- 清理页面缓存和 CDN 缓存，用无痕窗口打开首页、文章列表、文章详情和 `/?em_tools=list`。如果这些地址返回相同内容，检查缓存是否忽略了查询参数。
- 访问 `/?em_tools=hash`，检查嵌入工具和独立页返回链接。遇到空白或图标缺失，先在浏览器网络面板查 `tools.html`、`mdui/`、`assets/` 是否返回 404。
- 手机打开抽屉，切换磁贴和深浅色，展开文章底部的分享摘要图。桌面收起再展开侧栏，刷新确认状态保留。收藏和最近 30 篇阅读记录只保存在当前浏览器。
- 需要回滚时，先切到备用主题，把当前 `ecomter-material` 目录移到站点外，再将备份目录完整复制回 `wp-content/themes/ecomter-material`。重新启用并清缓存。主题目录备份不包含数据库和媒体库。
