<?php
defined( 'ABSPATH' ) || exit;
require_once __DIR__ . '/console.php';
require_once __DIR__ . '/discovery.php';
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
    if ( ! $links ) return '<p>暂时还没有公开的友链。</p>';
    $terms = wp_get_object_terms( wp_list_pluck( $links, 'link_id' ), 'link_category', [ 'fields' => 'all_with_object_id' ] );
    $groups = $categories = [];
    $styles = get_option( 'em_friend_styles', [] );
    if ( ! is_wp_error( $terms ) ) {
        foreach ( $terms as $term ) $categories[ $term->object_id ][] = $term->name;
    }
    foreach ( $links as $link ) {
        foreach ( $categories[ $link->link_id ] ?? [ '其他站点' ] as $name ) $groups[ $name ][] = $link;
    }
    ob_start();
    foreach ( $groups as $name => $members ) : ?>
    <section class="friend-group">
    <h2><?php echo esc_html( $name ); ?> <small><?php echo count( $members ); ?></small></h2>
    <div class="friend-grid">
      <?php foreach ( $members as $friend ) :
          $url = esc_url( $friend->link_url, [ 'https', 'http' ] );
          if ( ! $url ) continue;
          $image = esc_url( $friend->link_image, [ 'https' ] );
          $host = wp_parse_url( $friend->link_url, PHP_URL_HOST );
          $description = $friend->link_description ?: $host;
          $style = $styles[ $friend->link_id ] ?? [];
          $shape = absint( $style['shape'] ?? 0 );
          $hue = absint( crc32( (string) $host ) ) % 360;
          $color = sanitize_hex_color( $style['color'] ?? '' ) ?: "hsl($hue,62%,56%)";
      ?>
        <a class="friend-card shape-<?php echo $shape; ?>" style="--friend-color:<?php echo esc_attr( $color ); ?>" href="<?php echo $url; ?>" target="_blank" rel="noopener noreferrer">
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
    </div>
    </section>
    <?php endforeach;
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
    $vars[] = 'em_latest';
    $vars[] = 'em_tools';
    $vars[] = 'em_project';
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

// Tool content stays with the site. Only expose entries from its local catalog.
function em_tools_catalog() {
    static $catalog;
    if ( isset( $catalog ) ) return $catalog;
    $catalog = [
        'hash' => [
            'title' => '哈希与加密', 'icon' => 'fingerprint',
            'description' => '计算 SHA-256、MD5 和 SM3 摘要，或使用 SM4 加密和解密文本。',
            'seo_title' => '在线哈希计算与 SM4 加解密｜SHA-256、MD5、SM3',
            'summary' => '在浏览器本地计算文本的 SHA-256、MD5 或 SM3 摘要，或使用 SM4 对文本加密和解密。支持复制十六进制结果。',
            'guide' => [
                '计算摘要和加密文本有什么区别？',
                '要比较两段文本是否一致，选择「哈希」，指定同一种算法后分别计算摘要。原文中的空格和换行也会参与计算。',
                '需要还原原文时选择 SM4。解密时输入十六进制密文并使用与加密时相同的密钥。摘要不能用 SM4 解密。',
            ],
            'url' => get_theme_file_uri( '/tools.html' ),
            'panel' => get_theme_file_uri( '/tools.html' ) . '#panel',
        ],
    ];
    $path = ABSPATH . 'utilities/catalog.json';
    if ( ! is_readable( $path ) || ! is_readable( ABSPATH . 'utilities/index.html' ) ) return $catalog;
    $items = wp_json_file_decode( $path, [ 'associative' => true ] );
    foreach ( (array) $items as $item ) {
        $id = sanitize_key( $item['id'] ?? '' );
        if ( ! $id || 'list' === $id || isset( $catalog[ $id ] ) || empty( $item['title'] ) ) continue;
        $base = site_url( '/utilities/index.html' );
        $catalog[ $id ] = [
            'title' => $item['title'], 'icon' => $item['icon'] ?? 'build',
            'description' => $item['description'] ?? '',
            'summary' => $item['summary'] ?? $item['description'] ?? $item['title'],
            'seo_title' => $item['seo_title'] ?? $item['title'],
            'guide' => $item['guide'] ?? [],
            'url' => $base . '?from=wp#' . $id,
            'panel' => $base . '?panel=1#' . $id,
        ];
    }
    return $catalog;
}

function em_tools_view() {
    $view = get_query_var( 'em_tools' );
    if ( ! is_front_page() || ! is_string( $view ) || ! $view ) return '';
    return 'list' === $view || isset( em_tools_catalog()[ $view ] ) ? $view : '';
}

function em_tools_url( $view = 'list' ) {
    return add_query_arg( 'em_tools', $view, home_url( '/' ) );
}

function em_landing_page() {
    return is_front_page() && ! is_paged() && ! get_query_var( 'em_archive' ) && ! em_tools_view() && ! em_project_view();
}

// Date archives can use either ?m=YYYYMM or year/monthnum rewrite variables.
function em_archive_period() {
    $period = (string) get_query_var( 'm' );
    return [
        (int) ( get_query_var( 'year' ) ?: substr( $period, 0, 4 ) ),
        (int) ( get_query_var( 'monthnum' ) ?: substr( $period, 4, 2 ) ),
    ];
}

function em_archive_title( $title ) {
    if ( ! is_date() || is_search() ) return $title;
    [ $year, $month ] = em_archive_period();
    if ( ! $year ) return $title;
    $label = $year . ' 年';
    if ( $month ) $label .= ' ' . $month . ' 月';
    if ( is_day() ) $label .= ' ' . (int) ( get_query_var( 'day' ) ?: substr( (string) get_query_var( 'm' ), 6, 2 ) ) . ' 日';
    return $label;
}
add_filter( 'get_the_archive_title', 'em_archive_title' );

add_filter( 'document_title_parts', function ( $parts ) {
    if ( em_project_view() ) return [ 'title' => em_project_info()['seo_title'], 'site' => get_bloginfo( 'name' ) ];
    if ( is_date() ) $parts['title'] = em_archive_title( $parts['title'] ?? '' );
    if ( em_tools_view() ) {
        $parts['title'] = ( em_tools_catalog()[ em_tools_view() ]['seo_title'] ?? '在线工具箱' ) . ' · ' . get_bloginfo( 'name' );
        unset( $parts['tagline'], $parts['site'] );
    } elseif ( is_front_page() && get_query_var( 'em_archive' ) ) {
        $parts['title'] = '全部文章 · ' . get_bloginfo( 'name' );
        unset( $parts['tagline'], $parts['site'] );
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
            'isPartOf' => [ '@type' => 'WebSite', '@id' => $url . '#website', 'url' => $url, 'name' => $site ],
            'mainEntity' => [ '@type' => 'Person', 'name' => em_option( 'name' ), 'sameAs' => array_values( array_filter( [ em_option( 'github' ) ] ) ) ],
        ];
    } elseif ( em_project_view() ) {
        $project = em_project_info();
        $url = $project['url'];
        $description = $project['summary'];
        $schema = em_project_schema( $project );
    } elseif ( em_tools_view() ) {
        $url = em_tools_url( em_tools_view() );
        $catalog = em_tools_catalog();
        $description = $catalog[ em_tools_view() ]['summary'] ?? '在线工具箱提供' . implode( '、', array_column( $catalog, 'title' ) ) . '。打开即可使用，输入内容在浏览器本地处理。';
        $schema = em_tools_schema( em_tools_view(), $url, $description, $site );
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
    if ( ! is_singular() || em_tools_view() || em_project_view() ) printf( '<link rel="canonical" href="%s">', esc_url( $url ) );
    if ( isset( $schema ) ) {
        $schema = [ '@context' => 'https://schema.org' ] + $schema;
        if ( ! isset( $schema['@graph'] ) ) $schema += [ 'url' => $url, 'description' => $description ];
        echo '<script type="application/ld+json">' . wp_json_encode( $schema, JSON_HEX_TAG ) . '</script>';
    }
    printf( '<meta property="og:url" content="%s"><meta property="og:site_name" content="%s"><meta name="twitter:card" content="%s">',
        esc_url( $url ), esc_attr( $site ), is_singular() && has_post_thumbnail() ? 'summary_large_image' : 'summary' );
    if ( $image ) printf( '<meta property="og:image" content="%1$s"><meta name="twitter:image" content="%1$s">', esc_url( $image ) );
    printf( '<meta name="twitter:title" content="%s"><meta name="twitter:description" content="%s">',
        esc_attr( wp_get_document_title() ), esc_attr( $description ) );
    if ( em_tools_view() || em_project_view() ) echo '<meta property="og:locale" content="zh_CN">';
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
    root.toggleAttribute('data-oled', mode === 'oled');
    if (['light', 'dark', 'oled'].includes(mode)) mdui.setTheme(mode === 'oled' ? 'dark' : mode);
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
