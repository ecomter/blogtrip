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

// Keep writing tools out of the site editor and custom post types.
add_action( 'enqueue_block_editor_assets', static function () {
    $screen = get_current_screen();
    if ( ! $screen || 'post' !== $screen->base || 'post' !== $screen->post_type ) return;
    $version = wp_get_theme()->get( 'Version' );
    wp_enqueue_script( 'em-writer', get_theme_file_uri( 'writer.js' ), [
        'wp-plugins', 'wp-editor', 'wp-edit-post', 'wp-block-editor', 'wp-blocks',
        'wp-components', 'wp-element', 'wp-data', 'wp-rich-text',
    ], $version, true );
    wp_enqueue_style( 'em-writer', get_theme_file_uri( 'writer.css' ), [], $version );
} );

add_action( 'after_setup_theme', static function () {
    add_theme_support( 'editor-styles' );
    add_editor_style( 'canvas.css' );
} );

add_action( 'enqueue_block_editor_assets', static function () {
    if ( 'post' !== get_current_screen()->base ) return;
    wp_enqueue_script( 'em-article-blocks', get_theme_file_uri( 'article-blocks.js' ),
        [ 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-hooks' ], wp_get_theme()->get( 'Version' ), true );
} );

// Keep card presentation separate from WordPress link ratings and descriptions.
add_action( 'add_meta_boxes_link', static function () {
    add_meta_box( 'em-friend-style', '友链卡片', static function ( $link ) {
        $cards = get_option( 'em_friend_styles', [] );
        $card = $cards[ $link->link_id ?? 0 ] ?? [];
        wp_nonce_field( 'em_friend_style', 'em_friend_nonce' );
        ?>
        <p><label>图标形状
          <select name="em_friend_shape">
            <?php foreach ( [ '圆形', '花瓣', '圆角方形' ] as $index => $label ) : ?>
              <option value="<?php echo $index; ?>" <?php selected( $index, $card['shape'] ?? 0 ); ?>><?php echo esc_html( $label ); ?></option>
            <?php endforeach; ?>
          </select>
        </label></p>
        <p><label>卡片点缀色
          <input name="em_friend_color" class="widefat" placeholder="自动 · 或填 #6750A4" value="<?php echo esc_attr( $card['color'] ?? '' ); ?>">
        </label></p>
        <p>用链接分类分组，描述作为简介。高级设置中可填 HTTPS 图像地址，留空时显示站名首字。</p>
        <?php
    }, 'link', 'side' );
} );

function em_save_friend_style( $id ) {
    if ( ! current_user_can( 'manage_links' ) || ! isset( $_POST['em_friend_nonce'] ) ||
        ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['em_friend_nonce'] ) ), 'em_friend_style' ) ) return;
    $cards = get_option( 'em_friend_styles', [] );
    $cards[ $id ] = [
        'shape' => min( 2, absint( $_POST['em_friend_shape'] ?? 0 ) ),
        'color' => sanitize_hex_color( wp_unslash( $_POST['em_friend_color'] ?? '' ) ) ?: '',
    ];
    update_option( 'em_friend_styles', $cards, false );
}
add_action( 'add_link', 'em_save_friend_style' );
add_action( 'edit_link', 'em_save_friend_style' );
add_action( 'deleted_link', static function ( $id ) {
    $cards = get_option( 'em_friend_styles', [] );
    unset( $cards[ $id ] );
    update_option( 'em_friend_styles', $cards, false );
} );
