<?php
defined( 'ABSPATH' ) || exit;

function em_card_text( $html ) {
    $text = wp_strip_all_tags( strip_shortcodes( preg_replace( '~<br\s*/?>~i', ' ', $html ) ) );
    $text = html_entity_decode( $text, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
    return trim( preg_replace( '/[\s\p{Z}]+/u', ' ', $text ) );
}

function em_card_excerpt( WP_Post $post ) {
    if ( post_password_required( $post ) ) return '这篇文章受密码保护。';
    $manual = em_card_text( $post->post_excerpt );
    if ( $manual !== '' ) return $manual;

    // Use the outline for step-by-step guides instead of concatenating instructions.
    $html = preg_replace( '~<(pre|figure|table|blockquote|script|style)\b[^>]*>.*?</\1>~is', '', $post->post_content );
    preg_match_all( '~<h2\b[^>]*>(.*?)</h2>~is', $html, $matches );
    $steps = [];
    foreach ( $matches[1] as $heading ) {
        if ( preg_match( '/^第[一二三四五六七八九十\d]+步\s*[:：]\s*(.+)/u', em_card_text( $heading ), $match ) ) {
            $steps[] = $match[1];
        }
    }
    if ( count( $steps ) >= 2 ) return implode( ' → ', array_slice( $steps, 0, 3 ) ) . ( count( $steps ) > 3 ? ' …' : '' );

    if ( ! preg_match( '~<p\b~i', $html ) ) $html = wpautop( $html );
    preg_match_all( '~<p\b[^>]*>(.*?)</p>~is', $html, $paragraphs );
    $fallback = '';
    foreach ( $paragraphs[1] as $paragraph ) {
        $text = em_card_text( $paragraph );
        if ( $text === '' ) continue;
        if ( $fallback === '' ) $fallback = $text;
        if ( count( $matches[1] ) >= 2 && preg_match( '/^(?:以下方案来自|转载自|原文链接)/u', $text ) ) {
            $topics = array_map( static function ( $heading ) {
                return rtrim( em_card_text( $heading ), ' :' );
            }, array_slice( $matches[1], 0, 3 ) );
            return preg_replace( '/：(?= · |$)/u', '', implode( ' · ', $topics ) );
        }
        if ( mb_strlen( $text ) < 15 || preg_match( '/^(?:[（(]|以下方案来自|转载自|原文链接|\d+[.、])|如有侵权/u', $text ) ) continue;
        $summary = '';
        foreach ( preg_split( '/(?<=[。！？!?])|(?<=\.)\s+/u', $text ) as $sentence ) {
            $next = $summary . ( str_ends_with( $summary, '.' ) ? ' ' : '' ) . $sentence;
            if ( $summary !== '' && mb_strlen( $next ) > 62 ) break;
            $summary = $next;
            if ( mb_strlen( $summary ) >= 30 ) break;
        }
        return wp_html_excerpt( $summary, 80, '…' );
    }
    return wp_html_excerpt( $fallback, 80, '…' );
}

// Keep the saved Argon block intact for editing or switching themes.
add_filter( 'render_block_argon/alert', function ( $html ) {
    $tags = new WP_HTML_Tag_Processor( $html );
    if ( $tags->next_tag( [ 'class_name' => 'wp-block-argon-alert' ] ) ) {
        $style = (string) $tags->get_attribute( 'style' );
        $clean = trim( preg_replace( '/(^|;)\s*background-color\s*:\s*#7889e8\s*(?=;|$)/i', '$1', $style ), " ;" );
        if ( $clean !== '' ) $tags->set_attribute( 'style', $clean );
        else $tags->remove_attribute( 'style' );
    }
    return $tags->get_updated_html();
} );

add_action( 'after_setup_theme', function () {
    foreach ( [ 'title-tag', 'automatic-feed-links', 'post-thumbnails', 'responsive-embeds', 'wp-block-styles', 'align-wide' ] as $feature ) {
        add_theme_support( $feature );
    }
    add_theme_support( 'html5', [ 'search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script' ] );
} );

add_filter( 'query_vars', function ( $vars ) {
    $vars[] = 'em_archive';
    return $vars;
} );

function em_landing_page() {
    return is_front_page() && ! is_paged() && ! get_query_var( 'em_archive' );
}

add_filter( 'document_title_parts', function ( $parts ) {
    if ( is_front_page() && get_query_var( 'em_archive' ) ) {
        $parts['title'] = '全部文章 · ' . get_bloginfo( 'name' );
        unset( $parts['tagline'] );
    }
    return $parts;
} );

add_action( 'wp_head', function () {
    if ( defined( 'WPSEO_VERSION' ) || defined( 'RANK_MATH_VERSION' ) ) return;
    if ( em_landing_page() ) {
        $description = '阅读 ecomter 的 Windows、Azure 与 UWP 开发笔记，了解 eComBox，使用浏览器本地哈希与加密工具。';
        $schema = [
            '@context' => 'https://schema.org', '@type' => 'ProfilePage',
            'mainEntity' => [ '@type' => 'Person', 'name' => 'ecomter', 'sameAs' => [ 'https://github.com/ecomter' ] ],
        ];
        echo '<script type="application/ld+json">' . wp_json_encode( $schema, JSON_HEX_TAG ) . '</script>';
    } elseif ( is_singular() && ! post_password_required() ) {
        $description = wp_html_excerpt( wp_strip_all_tags( strip_shortcodes( get_the_excerpt() ) ), 140, '…' );
    } else return;
    printf( '<meta name="description" content="%s"><meta property="og:title" content="%s"><meta property="og:description" content="%s"><meta property="og:type" content="%s">',
        esc_attr( $description ), esc_attr( wp_get_document_title() ), esc_attr( $description ), is_single() ? 'article' : 'website' );
} );

add_action( 'wp_enqueue_scripts', function () {
    $version = wp_get_theme()->get( 'Version' );
    wp_enqueue_style( 'em-mdui', get_theme_file_uri( 'mdui/mdui.css' ), [], $version );
    wp_enqueue_style( 'em-base', get_theme_file_uri( 'assets/css/main.css' ), [ 'em-mdui' ], $version );
    wp_enqueue_style( 'em-theme', get_stylesheet_uri(), [ 'em-base' ], $version );
    $files = [ 'mdui/mdui.global.js', 'assets/js/site-config.js', 'assets/js/site-ui.js' ];
    if ( em_landing_page() ) $files[] = 'assets/js/app.js';
    $deps = [];
    foreach ( $files as $file ) {
        $handle = 'em-' . basename( $file, '.js' );
        $early = in_array( $handle, [ 'em-mdui.global', 'em-site-config' ], true );
        wp_enqueue_script( $handle, get_theme_file_uri( $file ), $deps, $version, $early ? [] : [ 'strategy' => 'defer' ] );
        $deps = [ $handle ];
    }
    // Apply MDUI before the body paints. Keep the rest of the UI deferred.
    wp_add_inline_script( 'em-site-config', <<<'JS'
(() => {
    const colors = window.SiteThemeColors;
    let color, mode;
    try { color = sessionStorage.getItem('last-theme-color'); } catch {}
    try { mode = localStorage.getItem('theme'); } catch {}
    // Keep the palette while reading. Start a fresh one on entry or reload.
    const navigation = performance.getEntriesByType('navigation')[0]?.type;
    const internal = document.referrer.startsWith(location.origin + '/');
    const keep = navigation === 'back_forward' || (navigation !== 'reload' && internal);
    if (!keep || !colors.includes(color)) {
        const choices = colors.filter(candidate => candidate !== color);
        color = choices[Math.floor(Math.random() * choices.length)] || colors[0];
    }
    try { sessionStorage.setItem('last-theme-color', color); } catch {}
    if (['light', 'dark'].includes(mode)) mdui.setTheme(mode);
    mdui.setColorScheme(color);
    window.initialSiteColor = color;
})();
JS
    );
    if ( is_singular() && comments_open() && get_option( 'thread_comments' ) ) wp_enqueue_script( 'comment-reply' );
} );

function em_logo_url() {
    return get_site_icon_url( 128 ) ?: get_theme_file_uri( '/assets/mark.svg' );
}

add_action( 'wp_enqueue_scripts', function () {
    if ( is_singular( 'post' ) ) {
        $deps = [];
        $defer = [ 'strategy' => 'defer' ];
        if ( stripos( get_post_field( 'post_content', get_queried_object_id() ), '<pre' ) !== false && ! post_password_required() ) {
            wp_enqueue_script( 'em-highlight', get_theme_file_uri( 'highlight.min.js' ), [], '11.11.1', $defer );
            wp_enqueue_script( 'em-powershell', get_theme_file_uri( 'powershell.min.js' ), [ 'em-highlight' ], '11.11.1', $defer );
            $deps[] = 'em-powershell';
        }
        wp_enqueue_script( 'em-reader', get_theme_file_uri( 'reader.js' ), $deps, wp_get_theme()->get( 'Version' ), $defer );
    }
} );
