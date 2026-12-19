<?php
defined( 'ABSPATH' ) || exit;

// Each field defines its label, default, and input type or allowed choices.
function em_fields() {
    return [
        '个人资料' => [
            'name' => [ '昵称', 'ecomter', 'text' ],
            'avatar' => [ '头像 · 留空使用站点图标', '', 'image' ],
            'tagline' => [ '侧栏签名 · 留空使用站点副标题', '', 'text' ],
            'bio' => [ '首页介绍', "我写 Windows 和云计算的实践笔记，\n也用 C# 和 UWP 做些顺手的小工具。", 'textarea' ],
        ],
        '项目展示' => [
            'project_title' => [ '栏目标题', '我的项目', 'text' ],
            'projects' => [ '项目列表', 'eComBox | 一个 Windows 工具箱，集成日期倒计时、三角形计算器和连续翻译。 | 商店下载 | https://apps.microsoft.com/detail/9pgd590pn8c3?wt.mc_id=studentamb_215484 | https://github.com/ecomter/eComBox', 'textarea',
                '每行一个项目，按行排序。格式为 名称 | 简介 | 按钮文字 | 链接 | 源码链接。可省略末尾字段，清空隐藏栏目。' ],
        ],
        '社交与页脚' => [
            'github' => [ 'GitHub 地址', 'https://github.com/ecomter', 'url' ],
            'email' => [ '联系邮箱', 't1472580369@outlook.com', 'email' ],
            'social' => [ '更多社交链接', '', 'textarea', '每行填写 名称 | https://网址，显示在页脚和手机抽屉。' ],
            'icp' => [ '备案文字', '萌ICP备20220539号', 'text' ],
            'icp_url' => [ '备案链接', 'https://icp.gov.moe/?keyword=20220539', 'url' ],
        ],
        '导航与磁贴' => [
            'menu' => [ '主导航', "首页 | center\n文章 | articles\n工具 | tools\n友链 | friends\n关于 | about", 'textarea',
                '按行排序，删除行可隐藏入口。右侧填内置标识或 https://网址。友链和关于需有对应公开页面。' ],
            'tiles' => [ '默认显示动态磁贴', true, 'checkbox' ],
            'seconds' => [ '轮换间隔', '6.5', [ '4'=>'4 秒','6.5'=>'6.5 秒','10'=>'10 秒','15'=>'15 秒' ] ],
            'quote' => [ '磁贴固定寄语 · 留空使用每日一言', '', 'text' ],
        ],
        '访客默认外观' => [
            'color' => [ '主题色 · 清空后随机', '', 'color' ],
            'font' => [ '字体', 'default', [ 'default'=>'思源黑体','system'=>'系统默认','serif'=>'衬线' ] ],
            'motion' => [ '动画', 'full', [ 'full'=>'完整','light'=>'轻量','off'=>'关闭' ] ],
        ],
        '分享海报' => [
            'poster' => [ '海报署名 · 留空使用站点名称', '', 'text' ],
            'accent' => [ '强调色 · 清空后跟随主题', '', 'color' ],
            'scan' => [ '二维码提示', '扫码阅读原文', 'text' ],
            'cover' => [ '使用文章特色图片', true, 'checkbox' ],
        ],
        '搜索与社交摘要' => [
            'title' => [ '首页 SEO 标题 · 留空使用 WordPress 标题', '', 'text' ],
            'description' => [ '首页描述', '阅读 ecomter 的 Windows、Azure 与 UWP 开发笔记，了解 eComBox，使用浏览器本地哈希与加密工具。', 'textarea' ],
            'og' => [ '默认分享图片 · 文章特色图片优先', '', 'image' ],
        ],
    ];
}

function em_option( $key ) {
    static $fields;
    $fields ??= array_merge( ...array_values( em_fields() ) );
    $value = get_theme_mod( 'em_console_' . $key, $fields[$key][1] );
    return em_validate_field( $key, $fields[$key][2], $value ) ? $value : $fields[$key][1];
}

function em_rows( $value ) {
    $rows = [];
    foreach ( explode( "\n", $value ) as $line ) {
        if ( trim( $line ) !== '' ) $rows[] = array_map( 'trim', explode( '|', $line ) );
    }
    return $rows;
}

function em_http_url( $url ) {
    return preg_match( '~^https?://~i', $url ) && wp_parse_url( $url, PHP_URL_HOST ) && ! preg_match( '/[\s<>"]/', $url );
}

function em_validate_field( $key, $type, $value ) {
    if ( $type === 'checkbox' ) return is_bool( $value );
    if ( ! is_string( $value ) ) return false;
    if ( is_array( $type ) ) return isset( $type[$value] );
    if ( trim( $value ) === '' ) return ! in_array( $key, [ 'name', 'menu' ], true );
    if ( $type === 'color' ) return (bool) sanitize_hex_color( $value );
    if ( $type === 'email' ) return (bool) is_email( $value );
    if ( in_array( $type, [ 'url','image' ], true ) ) return em_http_url( $value );
    if ( in_array( $key, [ 'menu','social','projects' ], true ) ) {
        foreach ( em_rows( $value ) as $row ) {
            if ( $row[0] === '' ) return false;
            if ( 'projects' === $key ) {
                if ( count( $row ) > 5 ) return false;
                foreach ( [ 3,4 ] as $i ) if ( ! empty( $row[$i] ) && ! em_http_url( $row[$i] ) ) return false;
            } else {
                if ( count( $row ) !== 2 ) return false;
                if ( 'menu' === $key && in_array( $row[1], [ 'center','articles','tools','friends','about' ], true ) ) continue;
                if ( ! em_http_url( $row[1] ) ) return false;
            }
        }
    }
    return true;
}

add_action( 'admin_menu', static function () {
    add_theme_page( '主题控制台', '主题控制台', 'edit_theme_options', 'customize.php?autofocus[panel]=em_console' );
} );

add_action( 'customize_register', static function ( $manager ) {
    $manager->add_panel( 'em_console', [
        'title'=>'主题控制台', 'priority'=>1, 'description'=>'修改后预览，点击发布才会生效。访客已选择的偏好优先。'
    ] );
    foreach ( em_fields() as $label => $fields ) {
        $section = 'em_group_' . array_key_first( $fields );
        $manager->add_section( $section, [ 'title'=>$label, 'panel'=>'em_console' ] );
        foreach ( $fields as $key => $field ) {
            [ $title, $default, $type ] = $field;
            $id = 'em_console_' . $key;
            $manager->add_setting( $id, [
                'default'=>$default,
                'validate_callback'=>static function ( $errors, $value ) use ( $key, $type ) {
                    if ( ! em_validate_field( $key, $type, $value ) ) $errors->add( 'invalid', '请检查必填项、网址和分隔符格式。' );
                    return $errors;
                },
                'sanitize_callback'=>static function ( $value ) use ( $type ) {
                    if ( $type === 'checkbox' ) return (bool) $value;
                    if ( $type === 'textarea' ) return sanitize_textarea_field( $value );
                    if ( in_array( $type, [ 'image','url' ], true ) ) return esc_url_raw( $value, [ 'http','https' ] );
                    return sanitize_text_field( $value );
                },
            ] );
            $args = [ 'label'=>$title, 'section'=>$section, 'description'=>$field[3] ?? '' ];
            if ( 'image' === $type ) $manager->add_control( new WP_Customize_Image_Control( $manager, $id, $args ) );
            elseif ( 'color' === $type ) $manager->add_control( new WP_Customize_Color_Control( $manager, $id, $args ) );
            else $manager->add_control( $id, $args + ( is_array( $type ) ? [ 'type'=>'select','choices'=>$type ] : [ 'type'=>$type ] ) );
        }
    }
} );

add_action( 'customize_controls_enqueue_scripts', static function () {
    if ( ! current_user_can( 'edit_theme_options' ) ) return;
    $version = wp_get_theme()->get( 'Version' );
    wp_enqueue_script( 'em-console', get_theme_file_uri( 'console.js' ), [ 'customize-controls' ], $version, true );
    wp_enqueue_style( 'em-console', get_theme_file_uri( 'console.css' ), [], $version );
    $defaults = [];
    foreach ( em_fields() as $fields ) foreach ( $fields as $key => $field ) $defaults[$key] = $field[1];
    wp_add_inline_script( 'em-console', 'window.emDefaults=' . wp_json_encode( $defaults, JSON_HEX_TAG ) . ';', 'before' );
} );
