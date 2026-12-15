<?php
defined( 'ABSPATH' ) || exit;

// Close discussions without rewriting existing posts or deleting their comments.
foreach ( [ 'comments_open', 'pings_open', 'feed_links_show_comments_feed', 'feed_links_extra_show_post_comments_feed' ] as $hook ) {
    add_filter( $hook, '__return_false', PHP_INT_MAX );
}
add_filter( 'pre_option_default_comment_status', static fn() => 'closed' );
add_filter( 'pre_option_default_ping_status', static fn() => 'closed' );
add_filter( 'pre_option_default_pingback_flag', static fn() => 0 );
add_filter( 'pre_comment_approved', static fn() => new WP_Error( 'em_closed', '评论已关闭。', [ 'status' => 403 ] ), PHP_INT_MAX );
add_filter( 'rest_endpoints', static function ( $routes ) {
    foreach ( array_keys( $routes ) as $route ) {
        if ( preg_match( '~^/wp/v2/comments(?:/|$)~', $route ) ) unset( $routes[ $route ] );
    }
    return $routes;
} );
add_action( 'template_redirect', static function () {
    if ( is_comment_feed() ) wp_die( '评论已关闭。', '', [ 'response' => 410 ] );
}, 0 );
add_action( 'init', static function () {
    foreach ( get_post_types( [ 'public' => true ] ) as $type ) {
        remove_post_type_support( $type, 'comments' );
        remove_post_type_support( $type, 'trackbacks' );
    }
}, 100 );
add_action( 'admin_menu', static function () { remove_menu_page( 'edit-comments.php' ); }, 100 );
add_action( 'admin_bar_menu', static function ( $bar ) { $bar->remove_node( 'comments' ); }, 100 );
add_action( 'wp_dashboard_setup', static function () {
    remove_meta_box( 'dashboard_recent_comments', 'dashboard', 'normal' );
} );
add_filter( 'render_block_core/paragraph', static function ( $html ) {
    if ( is_page( 'friends' ) && trim( wp_strip_all_tags( $html ) ) === '想要添加友链的站长可以在此留言哦' ) return '';
    return $html;
} );

function em_like_count( $post_id ) {
    return count( get_post_meta( $post_id, '_em_like', false ) );
}

function em_post_like() {
    $id = absint( $_POST['post_id'] ?? 0 );
    $post = get_post( $id );
    if ( ! $id || ! $post || $post->post_type !== 'post' || $post->post_status !== 'publish' || post_password_required( $post ) ) {
        wp_send_json_error( null, 404 );
    }
    check_ajax_referer( 'em_like_' . $id, 'nonce' );
    $key = $_POST['key'] ?? '';
    $intent = $_POST['intent'] ?? '';
    if ( ! is_string( $key ) || ! preg_match( '/^[a-f0-9]{32}$/D', $key ) || ! in_array( $intent, [ 'read', 'like', 'unlike' ], true ) ) {
        wp_send_json_error( null, 400 );
    }
    $hash = wp_hash( $id . ':' . $key );
    $liked = in_array( $hash, get_post_meta( $id, '_em_like', false ), true );
    if ( $intent === 'like' && ! $liked ) {
        if ( ! add_post_meta( $id, '_em_like', $hash ) ) wp_send_json_error( null, 500 );
        $liked = true;
    } elseif ( $intent === 'unlike' && $liked ) {
        if ( ! delete_post_meta( $id, '_em_like', $hash ) ) wp_send_json_error( null, 500 );
        $liked = false;
    }
    wp_send_json_success( [ 'liked' => $liked, 'count' => em_like_count( $id ) ] );
}
add_action( 'wp_ajax_em_post_like', 'em_post_like' );
add_action( 'wp_ajax_nopriv_em_post_like', 'em_post_like' );
