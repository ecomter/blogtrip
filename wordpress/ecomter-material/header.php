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
  <header>
    <mdui-top-app-bar scroll-behavior="elevate">
      <div class="bar-content">
        <a class="brand" href="<?php echo esc_url( home_url( '/' ) ); ?>"><img src="<?php echo esc_url( em_logo_url() ); ?>" width="32" height="32" alt="">ecomter</a>
        <nav aria-label="主导航">
          <mdui-button variant="text" href="<?php echo esc_url( is_front_page() && ! is_paged() ? '#posts' : home_url( '/#posts' ) ); ?>">文章</mdui-button>
          <mdui-button variant="text" href="<?php echo esc_url( is_front_page() && ! is_paged() ? '#project' : home_url( '/#project' ) ); ?>">项目</mdui-button>
          <mdui-button variant="text" href="<?php echo esc_url( is_front_page() && ! is_paged() ? '#about' : home_url( '/#about' ) ); ?>">关于</mdui-button>
        </nav>
        <mdui-button-icon id="palette" icon="palette--outlined" title="主题色" aria-label="主题色"></mdui-button-icon>
        <mdui-button-icon id="mode" icon="brightness_auto" aria-label="切换明暗模式"></mdui-button-icon>
      </div>
    </mdui-top-app-bar>
  </header>
  <mdui-dialog id="colors" headline="选择主题色" close-on-overlay-click close-on-esc>
    <div class="swatches"></div>
    <mdui-button slot="action" variant="text" id="reset" icon="shuffle">随机换色</mdui-button>
    <mdui-button slot="action" variant="text" id="close">关闭</mdui-button>
  </mdui-dialog>
  <mdui-snackbar class="app-snackbar"></mdui-snackbar>
