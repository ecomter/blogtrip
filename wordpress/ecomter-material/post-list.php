<?php
$listing = $args['listing'];
if ( ! $listing->have_posts() ) {
    ?>
    <section class="em-empty">
      <mdui-icon name="<?php echo is_search() ? 'search_off' : 'article--outlined'; ?>" aria-hidden="true"></mdui-icon>
      <h2><?php echo is_search() ? '没有匹配的文章' : '这里还没有文章'; ?></h2>
      <?php if ( is_search() || is_archive() ) : ?>
        <p>试试更短的关键词，或浏览其他文章。</p>
        <a class="section-link" href="<?php echo esc_url( add_query_arg( 'em_archive','1',home_url( '/' ) ) ); ?>">查看全部文章 →</a>
      <?php endif; ?>
    </section>
    <?php
    return;
}
?>
<mdui-list class="posts">
  <?php while ( $listing->have_posts() ) : $listing->the_post();
    $categories = get_the_category();
    $excerpt = em_card_excerpt( get_post() );
  ?>
    <a href="<?php the_permalink(); ?>"<?php if ( ! is_user_logged_in() && ! post_password_required() && ! get_post()->post_password && 'publish' === get_post_status() ) echo ' data-warm'; ?>>
      <mdui-list-item nonclickable end-icon="arrow_forward">
        <mdui-icon slot="icon" class="badge" name="article--outlined"></mdui-icon>
        <div>
          <small><?php echo esc_html( $categories[0]->name ?? '页面' ); ?> · <?php echo esc_html( get_the_date( 'Y-m-d' ) ); ?></small>
          <h3><?php echo esc_html( get_the_title() ?: '未命名文章' ); ?></h3>
        </div>
        <?php if ( $excerpt !== '' ) : ?>
          <p slot="description" class="card-excerpt"><?php echo esc_html( $excerpt ); ?></p>
        <?php endif; ?>
      </mdui-list-item>
    </a>
  <?php endwhile; ?>
</mdui-list>
