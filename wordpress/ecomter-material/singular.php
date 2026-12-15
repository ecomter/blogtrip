<?php get_header(); ?>
<main class="reading">
  <?php while ( have_posts() ) : the_post(); ?>
    <article <?php post_class(); ?>>
      <a class="section-link" href="<?php echo esc_url( home_url( '/#posts' ) ); ?>">← 返回首页</a>
      <?php if ( is_singular( 'post' ) ) : ?>
        <div class="read-progress" aria-hidden="true"></div>
        <div class="story-head">
          <div class="story-topics"><?php the_category( ' ' ); ?></div>
          <h1><?php the_title(); ?></h1>
          <div class="meta">
            <time datetime="<?php echo esc_attr( get_the_date( DATE_W3C ) ); ?>"><mdui-icon name="calendar_today"></mdui-icon><?php echo esc_html( get_the_date( 'Y 年 n 月 j 日' ) ); ?></time>
            <span class="read-time" hidden><mdui-icon name="schedule"></mdui-icon></span>
            <?php edit_post_link( '编辑' ); ?>
          </div>
        </div>
      <?php else : ?>
        <h1><?php the_title(); ?></h1>
        <?php edit_post_link( '编辑' ); ?>
      <?php endif; ?>
      <div class="entry-content"><?php the_content(); wp_link_pages(); ?></div>
      <?php the_tags( '<div class="story-tags">#', '　#', '</div>' ); ?>
    </article>
    <?php
    if ( is_single() ) the_post_navigation( [
        'prev_text' => '<small>← 上一篇</small>%title',
        'next_text' => '<small>下一篇 →</small>%title',
    ] );
    if ( comments_open() || get_comments_number() ) comments_template();
    ?>
  <?php endwhile; ?>
</main>
<?php get_footer(); ?>
