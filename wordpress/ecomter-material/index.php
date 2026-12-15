<?php get_header(); ?>
<main class="reading">
  <?php
  global $wp_query;
  $title = '全部文章';
  if ( is_404() ) $title = '找不到这个页面';
  elseif ( is_search() ) $title = '搜索结果 · ' . get_search_query( false );
  elseif ( is_archive() ) $title = wp_strip_all_tags( get_the_archive_title() );
  get_template_part( 'section-heading', null, [
      'title' => $title,
      'icon' => is_search() || is_404() ? 'search' : 'article',
      'subtitle' => is_404() ? '' : sprintf( '共 %d 篇 · 第 %d 页', $wp_query->found_posts, max( 1, get_query_var( 'paged' ) ) ),
  ] );
  ?>
  <?php get_search_form(); ?>
  <?php if ( ! is_404() ) :
    get_template_part( 'post-list', null, [ 'listing' => $GLOBALS['wp_query'] ] );
    the_posts_pagination( [ 'prev_text' => '上一页', 'next_text' => '下一页' ] );
  endif; ?>
  <a class="section-link" href="<?php echo esc_url( home_url( '/' ) ); ?>">返回首页</a>
</main>
<?php get_footer(); ?>
