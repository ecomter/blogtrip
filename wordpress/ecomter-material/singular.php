<?php get_header(); ?>
<main class="reading"<?php if ( ! is_user_logged_in() && ! is_preview() && is_singular( 'post' ) && ! get_queried_object()->post_password && 'publish' === get_post_status() ) echo ' data-public-article'; ?>>
  <?php while ( have_posts() ) : the_post(); ?>
    <article <?php post_class(); ?>>
      <?php if ( is_singular( 'post' ) ) : ?>
        <a class="section-link" href="<?php echo esc_url( add_query_arg( 'em_archive', '1', home_url( '/' ) ) ); ?>">← 全部文章</a>
        <div class="read-progress" aria-hidden="true"></div>
        <div class="story-head">
          <div class="story-topics"><?php the_category( ' ' ); ?></div>
          <h1><?php the_title(); ?></h1>
          <div class="meta">
            <time datetime="<?php echo esc_attr( get_the_date( DATE_W3C ) ); ?>"><mdui-icon name="calendar_today"></mdui-icon><?php echo esc_html( get_the_date( 'Y 年 n 月 j 日' ) ); ?></time>
            <span class="read-time" hidden><mdui-icon name="schedule"></mdui-icon></span>
            <button type="button" class="em-bookmarks" aria-haspopup="dialog"><mdui-icon name="bookmark_border"></mdui-icon>收藏夹</button>
            <?php edit_post_link( '编辑' ); ?>
          </div>
        </div>
      <?php else :
        get_template_part( 'section-heading', null, [
            'title' => get_the_title(),
            'icon' => is_page( 'friends' ) ? 'link' : ( is_page( 'about' ) ? 'person' : 'description' ),
            'subtitle' => is_page( 'friends' ) ? '常去的博客与站点' : '',
        ] );
      endif; ?>
      <div class="entry-content">
        <?php
        if ( is_page( 'friends' ) && ! post_password_required() && ! has_shortcode( get_the_content(), 'friendlinks' ) ) {
            echo em_friend_cards();
        }
        the_content();
        wp_link_pages();
        ?>
      </div>
      <?php the_tags( '<div class="story-tags">#', '　#', '</div>' ); ?>
      <?php if ( is_singular( 'post' ) && ! post_password_required() && get_post_status() === 'publish' ) : ?>
        <div class="post-feedback">
          <button class="post-like" type="button" aria-pressed="false" disabled
            data-post="<?php the_ID(); ?>" data-url="<?php echo esc_url( admin_url( 'admin-ajax.php' ) ); ?>"
            data-nonce="<?php echo esc_attr( wp_create_nonce( 'em_like_' . get_the_ID() ) ); ?>">
            <mdui-icon name="favorite_border" aria-hidden="true"></mdui-icon>
            <span>喜欢</span><strong><?php echo em_like_count( get_the_ID() ); ?></strong>
          </button>
          <button type="button" class="em-share" aria-haspopup="dialog"
            data-accent="<?php echo esc_attr( em_option( 'accent' ) ); ?>"
            data-scan="<?php echo esc_attr( em_option( 'scan' ) ); ?>"
            data-site="<?php echo esc_attr( em_option( 'poster' ) ?: get_bloginfo( 'name' ) ); ?>"
            data-summary="<?php echo esc_attr( wp_html_excerpt( em_card_excerpt( get_post() ), 175, '…' ) ); ?>"
            data-cover="<?php echo esc_url( em_option( 'cover' ) ? get_the_post_thumbnail_url( get_post(), 'large' ) : '' ); ?>"
            data-url="<?php echo esc_url( get_permalink() ); ?>">
            <mdui-icon name="share" aria-hidden="true"></mdui-icon>分享
          </button>
          <span role="status" class="like-message"></span>
        </div>
      <?php endif; ?>
    </article>
    <?php
    if ( is_single() ) the_post_navigation( [
        'prev_text' => '<small>← 上一篇</small>%title',
        'next_text' => '<small>下一篇 →</small>%title',
    ] );
    ?>
  <?php endwhile; ?>
</main>
<?php get_footer(); ?>
