<form role="search" method="get" class="search-form" action="<?php echo esc_url( home_url( '/' ) ); ?>">
  <label><input type="search" class="search-field" placeholder="搜索文章标题或正文" aria-label="搜索文章标题或正文" name="s" value="<?php echo get_search_query(); ?>" required maxlength="150"></label>
  <button type="submit" class="search-submit">搜索</button>
</form>
