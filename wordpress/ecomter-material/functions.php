<?php
defined( 'ABSPATH' ) || exit;
require_once __DIR__ . '/console.php';
require_once __DIR__ . '/feedback.php';
if ( is_admin() ) require_once __DIR__ . '/admin.php';

// Use the original WordPress links table and its built-in editing screens.
add_filter( 'pre_option_link_manager_enabled', '__return_true' );

function em_public_pages() {
    static $pages;
    if ( isset( $pages ) ) return $pages;
    $pages = [];
    foreach ( [ 'friends' => '友链', 'about' => '关于' ] as $slug => $label ) {
        $page = get_page_by_path( $slug );
        if ( $page && is_post_publicly_viewable( $page ) ) {
            $pages[ $slug ] = [ 'label' => $label, 'url' => get_permalink( $page ), 'id' => $page->ID ];
        }
    }
    return $pages;
}

function em_friend_cards() {
    $links = get_bookmarks( [ 'hide_invisible' => true, 'orderby' => 'name' ] );
    ob_start();
    ?>
    <div class="friend-grid">
      <?php foreach ( $links as $friend ) :
          $url = esc_url( $friend->link_url, [ 'https', 'http' ] );
          if ( ! $url ) continue;
          $image = esc_url( $friend->link_image, [ 'https' ] );
          $description = $friend->link_description ?: wp_parse_url( $friend->link_url, PHP_URL_HOST );
      ?>
        <a class="friend-card" href="<?php echo $url; ?>" target="_blank" rel="noopener noreferrer">
          <span class="friend-avatar" aria-hidden="true">
            <?php echo esc_html( mb_substr( $friend->link_name, 0, 1 ) ); ?>
            <?php if ( $image ) : ?>
              <img src="<?php echo $image; ?>" alt="" loading="lazy" referrerpolicy="no-referrer" width="52" height="52" onerror="this.remove()">
            <?php endif; ?>
          </span>
          <span><strong><?php echo esc_html( $friend->link_name ); ?></strong><small><?php echo esc_html( $description ); ?></small></span>
          <mdui-icon name="arrow_outward" aria-hidden="true"></mdui-icon>
        </a>
      <?php endforeach; ?>
      <?php if ( ! $links ) : ?><p>暂时还没有公开的友链。</p><?php endif; ?>
    </div>
    <?php
    return ob_get_clean();
}

add_action( 'init', function () {
    if ( ! shortcode_exists( 'friendlinks' ) ) add_shortcode( 'friendlinks', 'em_friend_cards' );
} );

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
    $vars[] = 'em_tools';
    return $vars;
} );

add_action( 'pre_get_posts', static function ( $query ) {
    if ( is_admin() || ! $query->is_main_query() || $query->is_feed() ) return;
    if ( $query->is_search() ) $query->set( 'post_type', 'post' );
    if ( $query->is_search() || ( $query->is_home() && ( $query->get( 'em_archive' ) || $query->is_paged() ) ) ) {
        $query->set( 'posts_per_page', 10 );
        $query->set( 'ignore_sticky_posts', true );
    }
} );

function em_tools_view() {
    $view = get_query_var( 'em_tools' );
    return is_front_page() && in_array( $view, [ 'list', 'hash' ], true ) ? $view : '';
}

function em_tools_url( $view = 'list' ) {
    return add_query_arg( 'em_tools', $view, home_url( '/' ) );
}

function em_landing_page() {
    return is_front_page() && ! is_paged() && ! get_query_var( 'em_archive' ) && ! em_tools_view();
}

add_filter( 'document_title_parts', function ( $parts ) {
    if ( em_tools_view() ) {
        $parts['title'] = ( em_tools_view() === 'hash' ? '哈希与加密' : '工具' ) . ' · ' . get_bloginfo( 'name' );
        unset( $parts['tagline'] );
    } elseif ( is_front_page() && get_query_var( 'em_archive' ) ) {
        $parts['title'] = '全部文章 · ' . get_bloginfo( 'name' );
        unset( $parts['tagline'] );
    }
    if ( em_landing_page() && em_option( 'title' ) ) return [ 'title'=>em_option( 'title' ) ];
    return $parts;
} );

add_filter( 'wp_robots', static function ( $robots ) {
    if ( is_search() || is_404() || ( is_singular() && post_password_required() ) ) {
        unset( $robots['index'] );
        $robots['noindex'] = true;
    }
    return $robots;
} );

add_action( 'wp_head', function () {
    if ( defined( 'WPSEO_VERSION' ) || defined( 'RANK_MATH_VERSION' ) || defined( 'AIOSEO_VERSION' ) ||
         defined( 'SEOPRESS_VERSION' ) || is_search() || is_404() || is_preview() ) return;
    $image = em_option( 'og' ) ?: get_site_icon_url( 512 );
    $site = get_bloginfo( 'name' );
    $page = max( 1, (int) get_query_var( 'paged' ) );
    $url = home_url( '/' );
    if ( em_landing_page() ) {
        $description = em_option( 'description' ) ?: em_option( 'bio' );
        $schema = [
            '@type' => 'ProfilePage',
            'mainEntity' => [ '@type' => 'Person', 'name' => em_option( 'name' ), 'sameAs' => array_values( array_filter( [ em_option( 'github' ) ] ) ) ],
        ];
    } elseif ( em_tools_view() ) {
        $url = em_tools_url( em_tools_view() );
        $description = em_tools_view() === 'hash' ? '在浏览器本地计算文本哈希，使用 SM4 加密或解密文本。' : '浏览 ' . em_option( 'name' ) . ' 的在线工具，快速打开哈希与加密工具。';
    } elseif ( is_singular() ) {
        $post = get_queried_object();
        if ( post_password_required( $post ) || ! is_post_publicly_viewable( $post ) ) return;
        $url = wp_get_canonical_url( $post ) ?: get_permalink( $post );
        $description = wp_html_excerpt( em_card_excerpt( $post ) ?: get_the_title( $post ), 140, '…' );
        $image = get_the_post_thumbnail_url( $post, 'full' ) ?: $image;
        if ( is_singular( 'post' ) ) {
            $schema = [
                '@type' => 'BlogPosting', 'headline' => get_the_title( $post ),
                'mainEntityOfPage' => $url,
                'datePublished' => get_the_date( DATE_W3C, $post ),
                'dateModified' => get_the_modified_date( DATE_W3C, $post ),
                'author' => [ '@type' => 'Person', 'name' => get_the_author_meta( 'display_name', $post->post_author ) ],
            ];
            if ( has_post_thumbnail( $post ) ) $schema['image'] = $image;
        }
    } elseif ( is_home() || is_archive() ) {
        $url = is_home() ? add_query_arg( 'em_archive', '1', home_url( '/' ) ) : get_pagenum_link( $page, false );
        if ( is_home() && $page > 1 ) $url = add_query_arg( 'paged', $page, $url );
        $url = remove_query_arg( [ 'utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','gclid' ], $url );
        $label = is_home() ? '全部文章' : wp_strip_all_tags( get_the_archive_title() );
        $description = sprintf( '%s · %s，按发布时间浏览 Windows、云计算与开发笔记。', $site, $label );
        if ( $page > 1 ) $description .= '第 ' . $page . ' 页。';
    } else return;
    if ( ! is_singular() ) printf( '<link rel="canonical" href="%s">', esc_url( $url ) );
    if ( isset( $schema ) ) {
        $schema = [ '@context' => 'https://schema.org' ] + $schema + [ 'url' => $url, 'description' => $description ];
        echo '<script type="application/ld+json">' . wp_json_encode( $schema, JSON_HEX_TAG ) . '</script>';
    }
    printf( '<meta property="og:url" content="%s"><meta property="og:site_name" content="%s"><meta name="twitter:card" content="%s">',
        esc_url( $url ), esc_attr( $site ), is_singular() && has_post_thumbnail() ? 'summary_large_image' : 'summary' );
    if ( $image ) printf( '<meta property="og:image" content="%s">', esc_url( $image ) );
    printf( '<meta name="description" content="%s"><meta property="og:title" content="%s"><meta property="og:description" content="%s"><meta property="og:type" content="%s">',
        esc_attr( $description ), esc_attr( wp_get_document_title() ), esc_attr( $description ), is_single() ? 'article' : 'website' );
} );

add_action( 'wp_enqueue_scripts', function () {
    $version = wp_get_theme()->get( 'Version' );
    wp_enqueue_style( 'em-mdui', get_theme_file_uri( 'mdui/mdui.css' ), [], $version );
    wp_enqueue_style( 'em-fonts', get_theme_file_uri( 'assets/fonts/reading/fonts.css' ), [], $version );
    wp_enqueue_style( 'em-base', get_theme_file_uri( 'assets/css/main.css' ), [ 'em-mdui', 'em-fonts' ], $version );
    wp_enqueue_style( 'em-theme', get_stylesheet_uri(), [ 'em-base' ], $version );
    $files = [ 'mdui/mdui.global.js', 'assets/js/site-config.js', 'assets/js/site-ui.js' ];
    $files[] = 'assets/js/app.js';
    $deps = [];
    foreach ( $files as $file ) {
        $handle = 'em-' . basename( $file, '.js' );
        $early = in_array( $handle, [ 'em-mdui.global', 'em-site-config' ], true );
        wp_enqueue_script( $handle, get_theme_file_uri( $file ), $deps, $version, $early ? [] : [ 'strategy' => 'defer' ] );
        $deps = [ $handle ];
    }
    // Apply MDUI before the body paints. Keep the rest of the UI deferred.
    $defaults = [ 'preview'=>is_customize_preview() ];
    foreach ( [ 'color','motion','font','tiles','seconds' ] as $key ) $defaults[$key] = em_option( $key );
    wp_add_inline_script( 'em-site-config', 'window.emDefaults=' . wp_json_encode( $defaults, JSON_HEX_TAG ) . ';' );
    wp_add_inline_script( 'em-site-config', <<<'JS'
(() => {
    const defaults = window.emDefaults;
    const colors = window.SiteThemeColors;
    if (defaults.color && !colors.includes(defaults.color)) colors.unshift(defaults.color);
    const read = key => {
        try { if (!defaults.preview) return localStorage.getItem(key); } catch {}
    };
    const root = document.documentElement;
    root.classList.toggle('rail-wide',read('em-rail') === 'wide');
    const motion = read('em-motion') || defaults.motion;
    if (['light','off'].includes(motion)) root.dataset.motion = motion;
    const font = read('em-font') || defaults.font;
    const size = read('em-size');
    if (['serif','system'].includes(font)) root.dataset.font = font;
    if (['16px','18px','20px','22px'].includes(size)) root.style.setProperty('--em-size',size);
    let color, mode;
    try { color = sessionStorage.getItem('last-theme-color'); } catch {}
    try { mode = localStorage.getItem('theme'); } catch {}
    // Keep the palette while reading. Start a fresh one on entry or reload.
    const navigation = performance.getEntriesByType('navigation')[0]?.type;
    const internal = document.referrer.startsWith(location.origin + '/');
    const keep = navigation === 'back_forward' || (navigation !== 'reload' && internal);
    const chosen = read('em-color');
    if (colors.includes(chosen)) color = chosen;
    else if (defaults.color) color = defaults.color;
    else if (!keep || !colors.includes(color)) {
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
} );

function em_logo_url() {
    return em_option( 'avatar' ) ?: get_site_icon_url( 128 ) ?: get_theme_file_uri( '/assets/mark.svg' );
}

add_action( 'wp_enqueue_scripts', function () {
    $version = wp_get_theme()->get( 'Version' );
    $defer = [ 'strategy' => 'defer' ];
    if ( is_singular() ) wp_enqueue_script( 'em-reader', get_theme_file_uri( 'reader.js' ), [ 'em-app' ], $version, $defer );
    wp_enqueue_script( 'em-navigation', get_theme_file_uri( 'navigation.js' ), [ is_singular() ? 'em-reader' : 'em-app' ], $version, $defer );
} );

add_action( 'enqueue_block_assets', static function () {
    wp_enqueue_style( 'em-article-blocks', get_theme_file_uri( 'article-blocks.css' ), [], wp_get_theme()->get( 'Version' ) );
} );

// Leave the lead image and explicit fetch priorities to WordPress.
add_filter( 'the_content', static function ( $html ) {
    if ( is_admin() || ! is_singular() || ! in_the_loop() || ! str_contains( $html, '<img' ) ) return $html;
    $tags = new WP_HTML_Tag_Processor( $html );
    $lead = true;
    while ( $tags->next_tag( 'img' ) ) {
        if ( ! $lead && null === $tags->get_attribute( 'loading' ) && 'high' !== $tags->get_attribute( 'fetchpriority' ) ) {
            $tags->set_attribute( 'loading', 'lazy' );
        }
        $lead = false;
    }
    return $tags->get_updated_html();
}, 20 );
