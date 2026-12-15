<?php get_header(); ?>
<main class="reading">
  <h1><?php
    if ( is_404() ) echo '找不到这个页面';
    elseif ( is_search() ) echo '搜索结果 · ' . esc_html( get_search_query() );
    elseif ( is_archive() ) echo wp_kses_post( get_the_archive_title() );
    else echo '全部文章';
  ?></h1>
  <?php get_search_form(); ?>
  <?php if ( ! is_404() ) :
    get_template_part( 'post-list', null, [ 'listing' => $GLOBALS['wp_query'] ] );
    the_posts_pagination( [ 'prev_text' => '上一页', 'next_text' => '下一页' ] );
  endif; ?>
  <a class="section-link" href="<?php echo esc_url( home_url( '/' ) ); ?>">返回首页</a>
</main>
<?php get_footer(); ?>
