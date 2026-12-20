<?php
defined( 'ABSPATH' ) || exit;

// Core handles regular posts, pages, taxonomies, authors and the site root.
add_action( 'wp_sitemaps_init', static function ( $server ) {
    if ( ! $server->sitemaps_enabled() ) return;
    $provider = new class extends WP_Sitemaps_Provider {
        protected $name = 'blogtrip';
        protected $object_type = 'blogtrip';

        private function routes() {
            $urls = [ add_query_arg( 'em_archive', '1', home_url( '/' ) ), em_tools_url() ];
            foreach ( array_keys( em_tools_catalog() ) as $id ) $urls[] = em_tools_url( $id );
            if ( $project = em_project_info() ) $urls[] = $project['url'];
            return $urls;
        }

        public function get_max_num_pages( $object_subtype = '' ) {
            return $object_subtype ? 0 : (int) ceil( count( $this->routes() ) / wp_sitemaps_get_max_urls( $this->object_type ) );
        }

        public function get_url_list( $page_num, $object_subtype = '' ) {
            if ( $object_subtype || $page_num < 1 ) return [];
            $limit = wp_sitemaps_get_max_urls( $this->object_type );
            $urls = array_slice( $this->routes(), ( $page_num - 1 ) * $limit, $limit );
            return array_map( static fn( $url ) => [ 'loc' => $url ], $urls );
        }
    };
    wp_register_sitemap_provider( 'blogtrip', $provider );
} );

add_filter( 'wp_sitemaps_posts_query_args', static function ( $args ) {
    $args['has_password'] = false;
    return $args;
} );

function em_tools_schema( $view, $url, $description, $site ) {
    $catalog = em_tools_catalog();
    $trail = [ [ '首页', home_url( '/' ) ], [ '工具', em_tools_url() ] ];
    if ( isset( $catalog[ $view ] ) ) {
        $item = $catalog[ $view ];
        $trail[] = [ $item['title'], $url ];
        $entity = [
            '@type' => 'WebApplication', 'name' => $item['title'],
            'applicationCategory' => 'UtilitiesApplication', 'operatingSystem' => 'Any',
            'browserRequirements' => '需要启用 JavaScript 的现代浏览器',
            'isAccessibleForFree' => true, 'featureList' => $item['description'],
        ];
    } else {
        $entries = [];
        foreach ( $catalog as $id => $item ) {
            $entries[] = [
                '@type' => 'ListItem', 'position' => count( $entries ) + 1,
                'name' => $item['title'], 'url' => em_tools_url( $id ),
            ];
        }
        $entity = [
            '@type' => 'CollectionPage', 'name' => '在线工具',
            'mainEntity' => [ '@type' => 'ItemList', 'itemListElement' => $entries ],
        ];
    }
    $crumbs = [];
    foreach ( $trail as [ $name, $link ] ) {
        $crumbs[] = [ '@type' => 'ListItem', 'position' => count( $crumbs ) + 1, 'name' => $name, 'item' => $link ];
    }
    $entity += [
        'inLanguage' => 'zh-CN', 'url' => $url, 'description' => $description,
        'isPartOf' => [ '@type' => 'WebSite', '@id' => home_url( '/' ) . '#website', 'name' => $site, 'url' => home_url( '/' ) ],
    ];
    return [ '@graph' => [ $entity, [ '@type' => 'BreadcrumbList', 'itemListElement' => $crumbs ] ] ];
}

// A static front page can otherwise emit its own canonical for every tool.
add_action( 'wp', static function () {
    if ( em_tools_view() || em_project_view() ) {
        remove_action( 'wp_head', 'rel_canonical' );
        add_filter( 'language_attributes', static function ( $attributes ) {
            return preg_replace( '/\blang="[^"]*"/', 'lang="zh-CN"', $attributes );
        } );
    }
} );

// A missing site utility should not silently serve an indexable copy of home.
add_action( 'template_redirect', static function () {
    global $wp_query;
    if ( ! is_front_page() ) return;
    $bad_tool = get_query_var( 'em_tools' ) && ! em_tools_view();
    $bad_project = get_query_var( 'em_project' ) && ! em_project_view();
    if ( ! $bad_tool && ! $bad_project ) return;
    $wp_query->set_404();
    status_header( 404 );
    nocache_headers();
}, 1 );

// A project page exists only while the site lists it and supplies its content.
function em_project_info() {
    static $project;
    if ( isset( $project ) ) return $project;
    $project = [];
    $path = ABSPATH . 'utilities/ecombox.json';
    if ( ! is_readable( $path ) ) return [];
    foreach ( em_rows( em_option( 'projects' ) ) as $row ) {
        if ( strcasecmp( $row[0], 'eComBox' ) !== 0 ) continue;
        $data = wp_json_file_decode( $path, [ 'associative' => true ] );
        if ( empty( $data['title'] ) || empty( $data['features'] ) || empty( $data['links'] ) ) break;
        $project = $data;
        $project['url'] = add_query_arg( 'em_project', 'ecombox', home_url( '/' ) );
        break;
    }
    return $project;
}

function em_project_view() {
    return 'ecombox' === get_query_var( 'em_project' ) && is_front_page() && ! em_tools_view() && em_project_info();
}

function em_project_schema( $project ) {
    $links = array_values( $project['links'] );
    return [ '@graph' => [
        [
            '@type' => 'SoftwareApplication', 'name' => $project['title'],
            'url' => $project['url'], 'description' => $project['summary'],
            'operatingSystem' => 'Windows', 'applicationCategory' => 'UtilitiesApplication',
            'author' => [ '@type' => 'Person', 'name' => 'eComter', 'url' => 'https://github.com/ecomter' ],
            'featureList' => array_column( $project['features'], 0 ),
            'installUrl' => $links[0], 'sameAs' => $links,
        ],
        [ '@type' => 'BreadcrumbList', 'itemListElement' => [
            [ '@type' => 'ListItem', 'position' => 1, 'name' => '首页', 'item' => home_url( '/' ) ],
            [ '@type' => 'ListItem', 'position' => 2, 'name' => $project['title'], 'item' => $project['url'] ],
        ] ],
    ] ];
}

function em_search_destinations() {
    if ( ! is_search() || is_paged() || get_query_var( 'cat' ) ) return [];
    $words = preg_split( '/\s+/u', trim( get_search_query( false ) ), -1, PREG_SPLIT_NO_EMPTY );
    if ( ! $words ) return [];
    $items = [];
    if ( $project = em_project_info() ) {
        $items[] = [ $project['title'], $project['summary'], 'Windows 项目', $project['url'], '简易工具箱 eComter' ];
    }
    foreach ( em_tools_catalog() as $id => $item ) {
        $items[] = [ $item['title'], $item['summary'], '在线工具', em_tools_url( $id ),
            $item['seo_title'] . ' ' . $id . ' ' . implode( ' ', $item['guide'] ) ];
    }
    return array_filter( $items, static function ( $item ) use ( $words ) {
        $haystack = implode( ' ', [ $item[0], $item[1], $item[2], $item[4] ] );
        foreach ( $words as $word ) {
            if ( false === stripos( $haystack, $word ) ) return false;
        }
        return true;
    } );
}
