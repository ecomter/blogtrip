<!doctype html>
<html <?php language_attributes(); ?> class="mdui-theme-auto">
<head>
  <meta charset="<?php bloginfo( 'charset' ); ?>">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <?php if ( ! has_site_icon() ) : ?>
    <link rel="icon" href="<?php echo esc_url( em_logo_url() ); ?>">
  <?php endif; ?>
  <?php wp_head(); ?>
</head>
<body id="top" <?php body_class(); ?>>
  <?php wp_body_open(); ?>
  <div class="em-loader" role="status" aria-label="页面加载中" hidden>
    <img src="<?php echo esc_url( em_logo_url() ); ?>" alt="" width="42" height="42">
    <mdui-circular-progress></mdui-circular-progress>
  </div>
  <script>
    (() => {
      const spinner = document.currentScript.previousElementSibling;
      const line = document.createElement('mdui-linear-progress');
      line.className = 'em-progress';
      line.hidden = true;
      line.setAttribute('aria-label','正在加载页面');
      spinner.after(line);
      let timer;
      let mode = 'spinner';
      try { if (localStorage.getItem('em-loader') === 'line') mode = 'line'; } catch {}
      function hide() {
        clearTimeout(timer);
        spinner.hidden = line.hidden = true;
      }
      function start(duration = 12000) {
        hide();
        timer = setTimeout(() => {
          (mode === 'line' ? line : spinner).hidden = false;
          timer = setTimeout(hide, duration);
        }, 100);
      }
      window.emLoader = { start, hide };
      start();
      document.addEventListener('DOMContentLoaded', () => {
        hide();
        const option = document.getElementById('em-spinner');
        option.checked = mode === 'spinner';
        option.addEventListener('change', () => {
          mode = option.checked ? 'spinner' : 'line';
          try { localStorage.setItem('em-loader',mode); } catch {}
          start(document.querySelector('main[aria-busy]') ? 12000 : 750);
        });
      }, {once:true});
      window.addEventListener('pagehide', hide);
    })();
  </script>
  <?php
  $landing = em_landing_page();
  $items = [
      'center' => [ '首页', 'home', home_url( '/' ), $landing ],
      'articles' => [ '文章', 'article', add_query_arg( 'em_archive', '1', home_url( '/' ) ), ! $landing && ! em_tools_view() && ! em_project_view() && ( is_home() || is_archive() || is_search() || is_singular( 'post' ) || get_query_var( 'em_archive' ) ) ],
      'tools' => [ '工具', 'build', em_tools_url(), (bool) em_tools_view() ],
  ];
  foreach ( em_public_pages() as $slug => $item ) {
      $items[ $slug ] = [ $item['label'], $slug === 'friends' ? 'link' : 'person', $item['url'], is_page( $item['id'] ) ];
  }
  $builtins = $items;
  $items = [];
  foreach ( em_rows( em_option( 'menu' ) ) as $index => [ $label, $key ] ) {
      if ( isset( $builtins[$key] ) ) {
          $items[$key] = $builtins[$key];
          $items[$key][0] = $label;
      } elseif ( em_http_url( $key ) ) {
          $items['extra-' . $index] = [ $label, 'link', $key, false ];
      }
  }
  ?>
  <script>
    (() => {
      const root = document.documentElement;
      if (root.dataset.motion || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
      const navigation = performance.getEntriesByType('navigation')[0]?.type;
      if (navigation === 'back_forward' || location.hash) return;
      const landing = <?php echo wp_json_encode( $landing ); ?>;
      const entry = navigation === 'reload' || !document.referrer.startsWith(location.origin + '/');
      if (landing && entry) root.classList.add('tile-intro');
      try {
        if (matchMedia('(min-width:900px)').matches && !localStorage.getItem('em-rail-seen-v2')) {
          root.classList.add('rail-intro');
          localStorage.setItem('em-rail-seen-v2', '1');
        }
      } catch {}
      const finish = () => root.classList.remove('rail-intro', 'tile-intro');
      window.addEventListener('pagehide', finish, {once:true});
      document.addEventListener('DOMContentLoaded', () => setTimeout(finish, 950), {once:true});
    })();
  </script>
  <header class="site-bar" id="site-bar">
    <button class="rail-toggle" type="button" aria-controls="site-bar"><span aria-hidden="true"></span></button>
    <a class="brand" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="<?php echo esc_html( em_option( 'name' ) ); ?> 首页">
      <img src="<?php echo esc_url( em_logo_url() ); ?>" width="40" height="40" alt=""><span><?php echo esc_html( em_option( 'name' ) ); ?><small><?php echo esc_html( em_option( 'tagline' ) ?: get_bloginfo( 'description' ) ?: 'Developer & Blogger' ); ?></small></span>
    </a>
    <button id="em-find" type="button" title="站内搜索（/）" aria-label="站内搜索" aria-haspopup="dialog">
      <mdui-icon name="search" aria-hidden="true"></mdui-icon><span>搜索</span>
    </button>
    <div class="rail-group">探索</div>
    <nav aria-label="主导航">
      <?php foreach ( $items as $key => [ $label, $icon, $href, $active ] ) : ?>
        <a data-section="<?php echo esc_attr( $key ); ?>" href="<?php echo esc_url( $href ); ?>"<?php if ( $active ) echo ' aria-current="page"'; ?>>
          <span><mdui-icon data-icon="<?php echo esc_attr( $icon ); ?>" name="<?php echo esc_attr( $icon . ( $active ? '' : '--outlined' ) ); ?>" aria-hidden="true"></mdui-icon></span><?php echo esc_html( $label ); ?>
        </a>
      <?php endforeach; ?>
    </nav>
    <div class="rail-private">
      <div class="rail-group">个人</div>
      <button type="button" data-library="saved" aria-haspopup="dialog"><mdui-icon name="bookmark--outlined"></mdui-icon>收藏夹</button>
    </div>
    <?php
    $first_posts = get_posts( [ 'numberposts' => 1, 'orderby' => 'date', 'order' => 'ASC', 'post_status' => 'publish' ] );
    $first_date = $first_posts ? get_post_datetime( $first_posts[0] ) : false;
    $days = $first_date ? $first_date->setTime( 0, 0 )->diff( current_datetime()->setTime( 0, 0 ) )->days + 1 : 0;
    ?>
    <section class="rail-tile" aria-label="动态磁贴"
      data-archive="<?php echo esc_url( $builtins['articles'][2] ); ?>"
      data-quote="<?php echo esc_attr( em_option( 'quote' ) ); ?>"
      data-count="<?php echo (int) wp_count_posts()->publish; ?>" data-days="<?php echo (int) $days; ?>">
      <button type="button" class="tile-pause" aria-label="暂停轮换"><mdui-icon name="pause"></mdui-icon></button>
      <a class="tile-content"><small></small><b></b></a>
      <div class="tile-pages"></div>
    </section>
    <div class="bar-settings">
      <button type="button" id="palette" aria-haspopup="dialog" aria-controls="colors" aria-expanded="false" title="个性化" aria-label="个性化"><mdui-icon name="palette--outlined"></mdui-icon></button>
    </div>
  </header>
  <dialog class="em-find-dialog" aria-label="站内搜索">
    <div class="panel-title"><strong>站内搜索</strong><button type="button" aria-label="关闭搜索"><mdui-icon name="close"></mdui-icon></button></div>
    <?php get_search_form(); ?>
    <div class="em-search-start">
      <mdui-icon name="manage_search" aria-hidden="true"></mdui-icon>
      <p>输入关键词查找文章、工具或项目</p>
      <a href="<?php echo esc_url( $builtins['articles'][2] ); ?>">浏览全部文章 →</a>
    </div>
    <div class="em-found" role="status"></div>
  </dialog>
  <dialog id="colors" aria-labelledby="pref-title">
    <div class="pref-head">
      <strong id="pref-title">个性化</strong>
      <button type="button" id="close" aria-label="关闭" autofocus><mdui-icon name="close"></mdui-icon></button>
    </div>
    <div class="pref-body">
      <div class="pref-row">明暗模式<mdui-button id="mode" variant="tonal" icon="brightness_auto">跟随系统</mdui-button></div>
      <div class="pref-row">主题色<mdui-button variant="text" id="reset" icon="shuffle">随机换色</mdui-button></div>
      <div class="swatches" role="group" aria-label="主题色"></div>
      <div class="pref-type">
        <label>网站字体<select id="em-font">
          <option value="default">思源黑体</option>
          <option value="system">系统默认</option>
          <option value="serif">宋体 / 衬线</option>
        </select></label>
        <label>正文字号<select id="em-size">
          <option value="">默认</option><option>16px</option><option>18px</option><option>20px</option><option>22px</option>
        </select></label>
        <label>动效强度<select id="em-motion">
          <option value="full">完整</option><option value="light">轻量</option><option value="off">关闭</option>
        </select></label>
        <small class="motion-note">系统已开启减少动态效果</small>
      </div>
      <p class="pref-sample">阅读，让想法慢慢成形。</p>
      <label class="em-loader-choice"><span>侧栏动态磁贴<small>仅在侧栏或手机抽屉展开时显示</small></span><mdui-switch id="em-tiles" aria-label="侧栏动态磁贴"></mdui-switch></label>
      <label class="em-loader-choice"><span>Logo 加载动画<small>关闭后使用顶部进度条</small></span><mdui-switch id="em-spinner" aria-label="Logo 加载动画"></mdui-switch></label>
    </div>
  </dialog>
  <mdui-snackbar class="app-snackbar"></mdui-snackbar>
