<?php
defined( 'ABSPATH' ) || exit;

add_action( 'admin_enqueue_scripts', static function () {
    if ( ! in_array( get_current_screen()->id, [ 'dashboard', 'edit-post' ], true ) ) return;
    wp_enqueue_style( 'em-admin', get_theme_file_uri( 'admin.css' ), [], wp_get_theme()->get( 'Version' ) );
    wp_enqueue_script( 'em-admin', get_theme_file_uri( 'admin.js' ), [], wp_get_theme()->get( 'Version' ), true );
    wp_localize_script( 'em-admin', 'emAdmin', [
        'logo' => em_logo_url(),
        'nonce' => wp_create_nonce( 'em_drafts' ),
    ] );
} );

add_action( 'wp_dashboard_setup', static function () {
    if ( current_user_can( 'edit_posts' ) ) {
        wp_add_dashboard_widget( 'em_writing', '写作中心', 'em_writing_dashboard', null, null, 'normal', 'high' );
    }
} );

function em_writing_dashboard() {
    $drafts = get_posts( [
        'author' => get_current_user_id(),
        'post_status' => 'draft',
        'numberposts' => 3,
        'orderby' => 'modified',
    ] );
    ?>
    <div class="em-shortcuts">
        <a class="em-new" href="<?php echo esc_url( admin_url( 'post-new.php' ) ); ?>"><span class="dashicons dashicons-edit" aria-hidden="true"></span>写文章</a>
        <a href="<?php echo esc_url( admin_url( 'edit.php' ) ); ?>">全部文章</a>
        <a href="<?php echo esc_url( home_url( '/' ) ); ?>">查看首页</a>
    </div>
    <h3>我的草稿 <button type="button" class="button-link" id="em-refresh" hidden>刷新</button></h3>
    <?php if ( ! $drafts ) : ?><p>暂时没有草稿</p><?php endif; ?>
    <?php foreach ( $drafts as $draft ) :
        $url = get_edit_post_link( $draft->ID );
        if ( ! $url ) continue;
        ?>
        <a class="em-draft" href="<?php echo esc_url( $url ); ?>">
            <span><?php echo esc_html( get_the_title( $draft ) ?: '无标题' ); ?></span>
            <time datetime="<?php echo esc_attr( get_post_modified_time( 'c', false, $draft ) ); ?>"><?php echo esc_html( get_post_modified_time( 'Y-m-d', false, $draft ) ); ?></time>
        </a>
    <?php endforeach; ?>
    <div class="em-manage">
        <?php if ( current_user_can( 'manage_links' ) ) : ?>
            <a href="<?php echo esc_url( admin_url( 'link-manager.php' ) ); ?>">管理友链</a>
        <?php endif; ?>
        <?php foreach ( em_public_pages() as $page ) :
            $url = get_edit_post_link( $page['id'] );
            if ( $url ) : ?>
                <a href="<?php echo esc_url( $url ); ?>">编辑<?php echo esc_html( $page['label'] ); ?>页</a>
            <?php endif;
        endforeach; ?>
    </div>
    <?php
}

add_action( 'wp_ajax_em_drafts', static function () {
    check_ajax_referer( 'em_drafts' );
    if ( ! current_user_can( 'edit_posts' ) ) wp_send_json_error( null, 403 );
    ob_start();
    em_writing_dashboard();
    wp_send_json_success( ob_get_clean() );
} );

add_filter( 'manage_post_posts_columns', static function ( $columns ) {
    $columns['em_likes'] = '喜欢';
    return $columns;
} );
add_action( 'manage_post_posts_custom_column', static function ( $column, $id ) {
    if ( 'em_likes' !== $column ) return;
    echo '<span class="em-total">' . esc_html( number_format_i18n( em_like_count( $id ) ) ) . '</span>';
}, 10, 2 );
