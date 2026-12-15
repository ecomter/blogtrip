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
      const loader = document.currentScript.previousElementSibling;
      let timeout;
      function hide() {
        clearTimeout(timeout);
        loader.hidden = true;
      }
      function start(delay) {
        hide();
        timeout = setTimeout(() => {
          loader.hidden = false;
          timeout = setTimeout(hide, 8000);
        }, delay);
      }
      start(120);
      document.addEventListener('DOMContentLoaded', hide, {once:true});
      window.addEventListener('pageshow', hide);
      window.addEventListener('pagehide', hide);
      window.addEventListener('click', e => {
        if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        const link = e.composedPath().find(n => n.matches?.('a[href],mdui-button[href]'));
        if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
        const url = new URL(link.getAttribute('href'), location.href);
        if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
        start(0);
      });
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
    <nav aria-label="主导航">
      <?php foreach ( $items as $key => [ $label, $icon, $href, $active ] ) : ?>
        <a data-section="<?php echo esc_attr( $key ); ?>" href="<?php echo esc_url( $href ); ?>"<?php if ( $active ) echo ' aria-current="page"'; ?>>
          <span><mdui-icon name="<?php echo esc_attr( $icon ); ?>" aria-hidden="true"></mdui-icon></span><?php echo esc_html( $label ); ?>
        </a>
      <?php endforeach; ?>
    </nav>
    <div class="bar-settings">
      <mdui-button-icon id="palette" icon="palette--outlined" title="主题色" aria-label="主题色"></mdui-button-icon>
      <mdui-button-icon id="mode" icon="brightness_auto" aria-label="切换明暗模式"></mdui-button-icon>
    </div>
  </header>
  <mdui-dialog id="colors" headline="选择主题色" close-on-overlay-click close-on-esc>
    <div class="swatches"></div>
    <mdui-button slot="action" variant="text" id="reset" icon="shuffle">随机换色</mdui-button>
    <mdui-button slot="action" variant="text" id="close">关闭</mdui-button>
  </mdui-dialog>
  <mdui-snackbar class="app-snackbar"></mdui-snackbar>
