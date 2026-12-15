<footer>
    <div class="signature">
      <img src="<?php echo esc_url( em_logo_url() ); ?>" width="32" height="32" alt="">
      <span>© ecomter</span>
    </div>
    <div class="footer-links">
      <?php foreach ( em_public_pages() as $slug => $item ) : ?>
        <mdui-button variant="text" icon="<?php echo $slug === 'friends' ? 'link' : 'person--outlined'; ?>" href="<?php echo esc_url( $item['url'] ); ?>"><?php echo esc_html( $item['label'] ); ?></mdui-button>
      <?php endforeach; ?>
      <mdui-button variant="text" icon="code" href="https://github.com/ecomter">GitHub</mdui-button>
      <mdui-button variant="text" icon="mail--outlined" href="mailto:t1472580369@outlook.com">联系我</mdui-button>
    </div>
    <mdui-button-icon variant="tonal" icon="arrow_upward" href="#top" title="返回顶部" aria-label="返回顶部"></mdui-button-icon>
    <mdui-divider></mdui-divider>
    <a class="icp" href="https://icp.gov.moe/?keyword=20220539">萌ICP备20220539号 <mdui-icon name="arrow_outward"></mdui-icon></a>
  </footer>
  <?php wp_footer(); ?>
</body>
</html>
