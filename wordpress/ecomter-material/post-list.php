<?php
$listing = $args['listing'];
if ( ! $listing->have_posts() ) {
    echo '<p>没有找到文章。</p>';
    return;
}
?>
<mdui-list class="posts">
  <?php while ( $listing->have_posts() ) : $listing->the_post();
    $categories = get_the_category();
    $excerpt = em_card_excerpt( get_post() );
  ?>
    <a href="<?php the_permalink(); ?>">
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
