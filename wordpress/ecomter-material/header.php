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
      'center' => [ '中心', 'home', home_url( '/' ), $landing ],
      'articles' => [ '文章', 'article', add_query_arg( 'em_archive', '1', home_url( '/' ) ), ! $landing && ! em_tools_view() && ( is_home() || is_archive() || is_search() || is_singular( 'post' ) || get_query_var( 'em_archive' ) ) ],
      'tools' => [ '工具', 'build', em_tools_url(), (bool) em_tools_view() ],
  ];
  foreach ( em_public_pages() as $slug => $item ) {
      $items[ $slug ] = [ $item['label'], $slug === 'friends' ? 'link' : 'person', $item['url'], is_page( $item['id'] ) ];
  }
  ?>
  <script>
    (() => {
      if (!matchMedia('(min-width:900px) and (prefers-reduced-motion:no-preference)').matches) return;
      const root = document.documentElement;
      const navigation = performance.getEntriesByType('navigation')[0]?.type;
      if (navigation === 'back_forward' || location.hash) return;
      const landing = <?php echo wp_json_encode( $landing ); ?>;
      const entry = navigation === 'reload' || !document.referrer.startsWith(location.origin + '/');
      if (landing && entry) root.classList.add('tile-intro');
      try {
        if (!localStorage.getItem('em-rail-seen-v2')) {
          root.classList.add('rail-intro');
          localStorage.setItem('em-rail-seen-v2', '1');
        }
      } catch {}
      const finish = () => root.classList.remove('rail-intro', 'tile-intro');
      window.addEventListener('pagehide', finish, {once:true});
      document.addEventListener('DOMContentLoaded', () => setTimeout(finish, 950), {once:true});
    })();
  </script>
  <header class="site-bar">
    <a class="brand" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="ecomter 首页">
      <img src="<?php echo esc_url( em_logo_url() ); ?>" width="40" height="40" alt=""><span>ecomter</span>
    </a>
    <button id="em-find" type="button" title="搜索文章（/）" aria-label="搜索文章" aria-haspopup="dialog">
      <mdui-icon name="search" aria-hidden="true"></mdui-icon><span>搜索</span>
    </button>
    <nav aria-label="主导航">
      <?php foreach ( $items as $key => [ $label, $icon, $href, $active ] ) : ?>
        <a data-section="<?php echo esc_attr( $key ); ?>" href="<?php echo esc_url( $href ); ?>"<?php if ( $active ) echo ' aria-current="page"'; ?>>
          <span><mdui-icon name="<?php echo esc_attr( $icon ); ?>" aria-hidden="true"></mdui-icon></span><?php echo esc_html( $label ); ?>
        </a>
      <?php endforeach; ?>
    </nav>
    <div class="bar-settings">
      <mdui-button-icon id="palette" aria-haspopup="dialog" aria-controls="colors" aria-expanded="false" icon="palette--outlined" title="个性化" aria-label="个性化"></mdui-button-icon>
    </div>
  </header>
  <dialog class="em-find-dialog" aria-label="搜索文章">
    <div class="panel-title"><strong>搜索文章</strong><button type="button" aria-label="关闭搜索"><mdui-icon name="close"></mdui-icon></button></div>
    <?php get_search_form(); ?>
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
      </div>
      <p class="pref-sample">阅读，让想法慢慢成形。</p>
      <label class="em-loader-choice"><span>Logo 加载动画<small>关闭后使用顶部进度条</small></span><mdui-switch id="em-spinner" aria-label="Logo 加载动画"></mdui-switch></label>
    </div>
  </dialog>
  <mdui-snackbar class="app-snackbar"></mdui-snackbar>
