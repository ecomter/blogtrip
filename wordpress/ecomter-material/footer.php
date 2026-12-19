<footer>
    <div class="signature">
      <img src="<?php echo esc_url( em_logo_url() ); ?>" width="32" height="32" alt="">
      <span>© <?php echo esc_html( em_option( 'name' ) ); ?></span>
    </div>
    <div class="footer-links">
      <?php foreach ( em_public_pages() as $slug => $item ) : ?>
        <mdui-button variant="text" icon="<?php echo $slug === 'friends' ? 'link' : 'person--outlined'; ?>" href="<?php echo esc_url( $item['url'] ); ?>"><?php echo esc_html( $item['label'] ); ?></mdui-button>
      <?php endforeach; ?>
      <?php if ( em_option( 'github' ) ) : ?>
      <mdui-button variant="text" data-social icon="code" href="<?php echo esc_url( em_option( 'github' ) ); ?>">GitHub</mdui-button>
      <?php endif; ?>
      <?php if ( em_option( 'email' ) ) : ?>
        <mdui-button data-social variant="text" icon="mail--outlined" href="mailto:<?php echo esc_attr( em_option( 'email' ) ); ?>">联系我</mdui-button>
      <?php endif; ?>
      <?php foreach ( em_rows( em_option( 'social' ) ) as [ $label, $link ] ) : ?>
        <mdui-button data-social variant="text" icon="link" href="<?php echo esc_url( $link ); ?>"><?php echo esc_html( $label ); ?></mdui-button>
      <?php endforeach; ?>
    </div>
    <mdui-button-icon variant="tonal" icon="arrow_upward" href="#top" title="返回顶部" aria-label="返回顶部"></mdui-button-icon>
    <mdui-divider></mdui-divider>
    <?php if ( em_option( 'icp' ) ) : ?>
    <a class="icp" href="<?php echo esc_url( em_option( 'icp_url' ) ); ?>"><?php echo esc_html( em_option( 'icp' ) ); ?> <mdui-icon name="arrow_outward"></mdui-icon></a>
    <?php endif; ?>
  </footer>
  <?php wp_footer(); ?>
</body>
</html>
