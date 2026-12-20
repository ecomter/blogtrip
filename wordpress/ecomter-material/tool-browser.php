<?php
get_header();
$catalog = em_tools_catalog();
$detail = $catalog[ em_tools_view() ] ?? null;
?>
<main class="reading" lang="zh-CN">
  <nav class="tool-trail" aria-label="面包屑">
    <a href="<?php echo esc_url( home_url( '/' ) ); ?>">首页</a><span aria-hidden="true">/</span>
    <?php if ( $detail ) : ?>
      <a href="<?php echo esc_url( em_tools_url() ); ?>">全部工具</a><span aria-hidden="true">/</span>
    <?php endif; ?>
    <span aria-current="page"><?php echo esc_html( $detail['title'] ?? '全部工具' ); ?></span>
  </nav>
  <?php get_template_part( 'section-heading', null, [
      'title' => $detail['title'] ?? '工具',
      'icon' => $detail['icon'] ?? 'build',
      'subtitle' => $detail ? $detail['description'] : '在浏览器中直接使用的小工具，输入内容仅在本机处理',
  ] ); ?>
  <?php if ( ! $detail ) : ?>
    <div class="tool-catalog">
      <?php foreach ( $catalog as $id => $item ) : ?>
        <a class="tool-card" href="<?php echo esc_url( em_tools_url( $id ) ); ?>">
          <mdui-icon name="<?php echo esc_attr( $item['icon'] ?? 'build' ); ?>" aria-hidden="true"></mdui-icon>
          <div>
            <h2><?php echo esc_html( $item['title'] ); ?></h2>
            <p><?php echo esc_html( $item['description'] ?? '' ); ?></p>
          </div>
          <mdui-icon name="arrow_forward" aria-hidden="true"></mdui-icon>
        </a>
      <?php endforeach; ?>
    </div>
  <?php else : ?>
    <div class="tool-stage">
      <noscript>使用此工具需要启用 JavaScript。下方提供操作说明和示例。</noscript>
      <div id="tool-status" role="status">
        <mdui-circular-progress aria-label="工具加载中"></mdui-circular-progress>
        <span hidden>工具加载时间较长，请稍候或独立打开。</span>
      </div>
      <iframe title="<?php echo esc_attr( $detail['title'] ); ?>" id="tool-frame" src="<?php echo esc_url( $detail['panel'] ); ?>"></iframe>
    </div>
    <a class="section-link" href="<?php echo esc_url( $detail['url'] ); ?>" target="_blank" rel="noopener">独立打开 <mdui-icon name="open_in_new"></mdui-icon></a>
    <?php if ( ! empty( $detail['guide'] ) ) : ?>
      <section class="tool-guide">
        <h2><?php echo esc_html( $detail['guide'][0] ); ?></h2>
        <?php foreach ( array_slice( $detail['guide'], 1 ) as $paragraph ) : ?>
          <p><?php echo esc_html( $paragraph ); ?></p>
        <?php endforeach; ?>
      </section>
    <?php endif; ?>
    <?php if ( count( $catalog ) > 1 ) : ?>
      <nav class="tool-more" aria-label="其他工具">
        <?php foreach ( $catalog as $id => $item ) :
            if ( $id === em_tools_view() ) continue; ?>
          <a href="<?php echo esc_url( em_tools_url( $id ) ); ?>"><?php echo esc_html( $item['title'] ); ?></a>
        <?php endforeach; ?>
      </nav>
    <?php endif; ?>
  <?php endif; ?>
</main>
<?php get_footer(); ?>
