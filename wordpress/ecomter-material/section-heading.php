<div class="page-intro">
  <mdui-icon name="<?php echo esc_attr( $args['icon'] ); ?>" aria-hidden="true"></mdui-icon>
  <div>
    <h1><?php echo esc_html( $args['title'] ); ?></h1>
    <?php if ( ! empty( $args['subtitle'] ) ) : ?>
      <p><?php echo esc_html( $args['subtitle'] ); ?></p>
    <?php endif; ?>
    <?php if ( is_page( 'about' ) ) : ?>
      <?php if ( em_option( 'github' ) ) : ?>
      <a href="<?php echo esc_url( em_option( 'github' ) ); ?>">GitHub ↗</a>
      <?php endif; ?>
      <a href="<?php echo esc_url( home_url( '/#posts' ) ); ?>">阅读文章</a>
    <?php endif; ?>
  </div>
  <?php if ( ! empty( $args['timeline'] ) ) get_template_part( 'timeline' ); ?>
  <?php if ( is_page() ) edit_post_link( '编辑' ); ?>
</div>
