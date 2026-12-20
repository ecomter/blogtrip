<form role="search" method="get" class="search-form" action="<?php echo esc_url( home_url( '/' ) ); ?>">
  <label><input type="search" class="search-field" placeholder="搜索文章、工具或项目" aria-label="搜索文章、工具或项目" name="s" value="<?php echo get_search_query(); ?>" required maxlength="150"></label>
  <label class="em-filter"><span class="screen-reader-text">筛选文章分类</span><?php wp_dropdown_categories( [
      'show_option_all' => '全部内容', 'selected' => is_search() ? absint( get_query_var( 'cat' ) ) : 0,
      'hierarchical' => true, 'orderby' => 'name', 'id' => wp_unique_id( 'em-cat-' ),
      'class' => 'em-category',
  ] ); ?></label>
  <button type="submit" class="search-submit">搜索</button>
</form>
