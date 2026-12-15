<?php
if ( is_paged() || get_query_var( 'em_archive' ) ) {
    get_template_part( 'index' );
    return;
}
get_header();
?>
  <main>
    <section class="hero" id="about">
      <div>
        <h1>你好，我是 <strong>ecomter</strong></h1>
        <p>我写 Windows 和云计算的实践笔记，<br>也用 C# 和 UWP 做些顺手的小工具。</p>
        <div class="actions">
          <mdui-button href="#posts" icon="menu_book">阅读文章</mdui-button>
          <mdui-button variant="outlined" href="https://github.com/ecomter"><svg slot="icon" viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M12 0a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.38-1.33-1.75-1.33-1.75-1.09-.74.08-.73.08-.73 1.21.08 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.31c0 .32.22.69.83.58A12 12 0 0 0 12 0"/></svg>GitHub</mdui-button>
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
    <div class="columns">
      <section id="posts">
        <div class="heading">
          <h2>最新文章</h2>
          <a class="section-link" href="<?php echo esc_url( add_query_arg( 'em_archive', '1', home_url( '/' ) ) ); ?>">全部文章 <mdui-icon name="arrow_forward"></mdui-icon></a>
        </div>
        <?php
        $latest = new WP_Query( [
            'post_type' => 'post',
            'post_status' => 'publish',
            'posts_per_page' => 5,
            'ignore_sticky_posts' => true,
            'no_found_rows' => true,
        ] );
        get_template_part( 'post-list', null, [ 'listing' => $latest ] );
        wp_reset_postdata();
        ?>
      </section>
      <aside>
        <section id="project">
          <h2>我的项目</h2>
          <mdui-card variant="filled" class="project">
            <h3><mdui-icon name="widgets"></mdui-icon>eComBox</h3>
            <p>一个 Windows 工具箱，集成日期倒计时、三角形计算器和连续翻译。</p>
            <div class="actions">
              <mdui-button href="https://apps.microsoft.com/detail/9pgd590pn8c3?wt.mc_id=studentamb_215484" icon="download">商店下载</mdui-button>
              <mdui-button variant="text" href="https://github.com/ecomter/eComBox" end-icon="arrow_outward">源码</mdui-button>
            </div>
          </mdui-card>
        </section>
      </aside>
    </div>
    <section id="tools" aria-labelledby="tool-heading">
      <div class="heading">
        <h2 id="tool-heading">哈希与加密</h2>
        <a class="section-link" href="<?php echo esc_url( get_theme_file_uri( '/tools.html' ) ); ?>" target="_blank" rel="noopener" aria-label="独立打开哈希与加密工具">独立打开 <mdui-icon name="open_in_new"></mdui-icon></a>
      </div>
      <div class="tool-stage">
        <div id="tool-status" role="status">
          <mdui-circular-progress aria-label="工具加载中"></mdui-circular-progress>
          <span hidden>工具加载时间较长，请稍候或独立打开。</span>
        </div>
        <iframe title="哈希与加密工具" id="tool-frame" src="<?php echo esc_url( get_theme_file_uri( '/tools.html' ) ); ?>#panel"></iframe>
      </div>
    </section>
  </main>

<?php get_footer(); ?>
