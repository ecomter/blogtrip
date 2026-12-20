<?php
defined( 'ABSPATH' ) || exit;
// Count all published months, independently of the current page of posts.
global $wpdb;
$key = 'em-months-' . wp_cache_get_last_changed( 'posts' );
$months = wp_cache_get( $key, 'posts' );
if ( false === $months ) {
    $months = $wpdb->get_results( "SELECT YEAR(post_date) AS yr, MONTH(post_date) AS mo, COUNT(*) AS total
        FROM $wpdb->posts WHERE post_type='post' AND post_status='publish'
        GROUP BY YEAR(post_date), MONTH(post_date) ORDER BY yr DESC, mo DESC" );
    wp_cache_set( $key, $months, 'posts', HOUR_IN_SECONDS );
}
if ( ! $months ) return;
$years = [];
foreach ( $months as $month ) $years[ $month->yr ][] = $month;
[ $year, $num ] = em_archive_period();
$all = add_query_arg( 'em_archive', '1', home_url( '/' ) );
?>
<div class="em-time-actions">
  <?php if ( $year ) : ?>
    <a href="<?php echo esc_url( $all ); ?>" aria-label="清除时间筛选" title="清除时间筛选"><mdui-icon name="close"></mdui-icon></a>
  <?php endif; ?>
  <details class="em-time-picker">
    <summary aria-label="按时间浏览" title="按时间浏览"><mdui-icon name="calendar_month" aria-hidden="true"></mdui-icon><span>按时间浏览</span></summary>
    <nav class="em-timeline" aria-label="文章时间轴">
      <a href="<?php echo esc_url( $all ); ?>" <?php if ( ! $year ) echo 'aria-current="page"'; ?>>全部时间</a>
      <?php foreach ( $years as $yr => $rows ) : ?>
        <details <?php if ( $yr === ( $year ?: array_key_first( $years ) ) ) echo "open"; ?>>
          <summary><?php echo (int) $yr; ?> 年 <small><?php echo array_sum( wp_list_pluck( $rows, 'total' ) ); ?> 篇</small></summary>
          <div>
            <a href="<?php echo esc_url( get_year_link( $yr ) ); ?>" <?php if ( $year === $yr && ! $num ) echo 'aria-current="page"'; ?>>全年</a>
            <?php foreach ( $rows as $row ) : ?>
              <a href="<?php echo esc_url( get_month_link( $yr, $row->mo ) ); ?>" <?php if ( $year === $yr && $num === (int) $row->mo ) echo 'aria-current="page"'; ?>>
                <?php echo (int) $row->mo; ?> 月 <small><?php echo (int) $row->total; ?></small>
              </a>
            <?php endforeach; ?>
          </div>
        </details>
      <?php endforeach; ?>
    </nav>
  </details>
</div>
