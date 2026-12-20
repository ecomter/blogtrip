<?php
if ( em_project_view() ) {
    get_template_part( 'project-detail' );
    return;
}
if ( em_tools_view() ) {
    get_template_part( 'tool-browser' );
    return;
}
if ( is_paged() || get_query_var( 'em_archive' ) ) {
    get_template_part( 'index' );
    return;
}
get_header();
?>
  <main>
    <section class="hero" id="about">
      <div>
        <h1>你好，我是 <strong><?php echo esc_html( em_option( 'name' ) ); ?></strong></h1>
        <p><?php echo nl2br( esc_html( em_option( 'bio' ) ) ); ?></p>
        <div class="actions">
          <mdui-button href="#posts" icon="menu_book">阅读文章</mdui-button>
      <?php if ( em_option( 'github' ) ) : ?>
          <mdui-button variant="outlined" href="<?php echo esc_url( em_option( 'github' ) ); ?>"><svg slot="icon" viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M12 0a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.38-1.33-1.75-1.33-1.75-1.09-.74.08-.73.08-.73 1.21.08 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.31c0 .32.22.69.83.58A12 12 0 0 0 12 0"/></svg>GitHub</mdui-button>
      <?php endif; ?>
        </div>
      </div>
      <div class="art" aria-hidden="true">
        <div class="face"></div>
        <div class="motifs">
          <mdui-icon name="edit"></mdui-icon>
          <mdui-icon name="code"></mdui-icon>
        </div>
      </div>
    </section>
    <section data-nosnippet aria-label="每日一言">
      <mdui-card variant="filled" class="quote">
        <h2><mdui-icon name="format_quote"></mdui-icon>每日一言</h2>
        <div class="quote-body" role="status" aria-live="polite" aria-atomic="true">
          <div id="quote-loading">
            <mdui-circular-progress aria-hidden="true"></mdui-circular-progress>
            正在获取一言…
          </div>
          <p id="card-quote-text"></p>
          <small id="card-quote-author" hidden></small>
        </div>
        <div class="quote-actions">
          <mdui-button-icon id="btn-copy-quote" disabled icon="content_copy" aria-label="复制一言" title="复制"></mdui-button-icon>
          <mdui-button-icon id="btn-refresh-quote" disabled icon="refresh" aria-label="换一句" title="换一句"></mdui-button-icon>
        </div>
      </mdui-card>
    </section>
    <?php $projects = em_rows( em_option( 'projects' ) ); ?>
    <div class="columns home-sections">
      <?php if ( $projects ) : ?>
      <section id="project">
        <h2><?php echo esc_html( em_option( 'project_title' ) ); ?></h2>
        <?php foreach ( $projects as $project ) :
            [ $name, $intro, $label, $link, $source ] = array_pad( $project, 5, '' ); ?>
          <mdui-card variant="filled" class="project">
            <h3><mdui-icon name="widgets"></mdui-icon><?php if ( ! strcasecmp( $name, 'eComBox' ) && em_project_info() ) : ?>
                <a href="<?php echo esc_url( em_project_info()['url'] ); ?>"><?php echo esc_html( $name ); ?> ↗</a>
              <?php else : echo esc_html( $name ); endif; ?></h3>
            <p><?php echo esc_html( $intro ); ?></p>
            <div class="actions">
              <?php if ( $link ) : ?><mdui-button href="<?php echo esc_url( $link ); ?>" icon="download"><?php echo esc_html( $label ?: '查看' ); ?></mdui-button><?php endif; ?>
              <?php if ( $source ) : ?><mdui-button variant="text" href="<?php echo esc_url( $source ); ?>" end-icon="arrow_outward">源码</mdui-button><?php endif; ?>
            </div>
          </mdui-card>
        <?php endforeach; ?>
      </section>
      <?php endif; ?>
      <section id="posts">
        <div class="heading">
          <h2>最新文章</h2>
          <a class="section-link" href="<?php echo esc_url( add_query_arg( 'em_archive', '1', home_url( '/' ) ) ); ?>">全部文章 <mdui-icon name="arrow_forward"></mdui-icon></a>
        </div>
        <?php
        $latest_page = max( 1, min( 10, (int) get_query_var( 'em_latest' ) ) );
        $latest_args = [
            'post_type' => 'post',
            'post_status' => 'publish',
            'posts_per_page' => 10,
            'paged' => $latest_page,
            'orderby' => [ 'date' => 'DESC', 'ID' => 'DESC' ],
            'ignore_sticky_posts' => true,
        ];
        $latest = new WP_Query( $latest_args );
        if ( $latest_page > 1 && ! $latest->post_count ) {
            $latest_page = $latest_args['paged'] = 1;
            $latest = new WP_Query( $latest_args );
        }
        $latest_pages = min( 10, $latest->max_num_pages );
        get_template_part( 'post-list', null, [ 'listing' => $latest ] );
        wp_reset_postdata();
        if ( $latest_pages > 1 ) :
            $latest_url = static function ( $page ) {
                $home = home_url( '/' );
                return ( 1 === $page ? $home : add_query_arg( 'em_latest', $page, $home ) ) . '#posts';
            };
        ?>
          <nav class="latest-pages" aria-label="最新文章分页">
            <?php if ( $latest_page > 1 ) : ?>
              <a href="<?php echo esc_url( $latest_url( $latest_page - 1 ) ); ?>">上一页</a>
            <?php endif; ?>
            <span aria-current="page">第 <?php echo $latest_page; ?> / <?php echo $latest_pages; ?> 页</span>
            <?php if ( $latest_page < $latest_pages ) : ?>
              <a href="<?php echo esc_url( $latest_url( $latest_page + 1 ) ); ?>">下一页</a>
            <?php endif; ?>
          </nav>
        <?php endif; ?>
      </section>
    </div>
  </main>
<?php get_footer(); ?>
