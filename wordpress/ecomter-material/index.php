<?php get_header(); ?>
<main class="reading">
  <?php
  global $wp_query;
  if ( is_404() ) : ?>
    <section class="em-lost">
      <div aria-hidden="true">4<span></span>4</div>
      <h1>找不到这个页面</h1>
      <p>链接可能有误，或页面已移走。试试搜索文章。</p>
      <?php get_search_form(); ?>
      <a class="section-link" href="<?php echo esc_url( home_url( '/' ) ); ?>">返回首页</a>
      <a class="section-link" href="<?php echo esc_url( add_query_arg( 'em_archive', '1', home_url( '/' ) ) ); ?>">浏览全部文章</a>
    </section>
  <?php else :
    $matches = em_search_destinations();
    $title = '全部文章';
    if ( is_search() ) $title = '搜索结果 · ' . get_search_query( false );
    elseif ( is_archive() ) $title = wp_strip_all_tags( get_the_archive_title() );
    get_template_part( 'section-heading', null, [
        'title' => $title,
        'timeline' => ! is_search() && ( is_home() || is_date() || get_query_var( 'em_archive' ) ),
        'icon' => is_search() ? 'search' : 'article',
        'subtitle' => ! $wp_query->found_posts ? '' : sprintf( '文章 %d 篇 · 第 %d 页', $wp_query->found_posts, max( 1, get_query_var( 'paged' ) ) ),
    ] );
    get_search_form();
    if ( $matches ) : ?>
      <div class="destination-hits">
        <?php foreach ( $matches as [ $name, $text, $kind, $url ] ) : ?>
          <a href="<?php echo esc_url( $url ); ?>">
            <small><?php echo esc_html( $kind ); ?></small>
            <h3><?php echo esc_html( $name ); ?></h3>
            <p class="card-excerpt"><?php echo esc_html( $text ); ?></p>
          </a>
        <?php endforeach; ?>
      </div>
    <?php endif;
    if ( ! $matches || $wp_query->have_posts() ) get_template_part( 'post-list', null, [ 'listing' => $wp_query ] );
    the_posts_pagination( [ 'prev_text' => '上一页', 'next_text' => '下一页' ] ); ?>
    <a class="section-link" href="<?php echo esc_url( home_url( '/' ) ); ?>">返回首页</a>
  <?php endif; ?>
</main>
<?php get_footer(); ?>
