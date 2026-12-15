<?php
get_header();
$detail = em_tools_view() === 'hash';
?>
<main class="reading">
  <?php if ( $detail ) : ?>
    <a class="section-link" href="<?php echo esc_url( em_tools_url() ); ?>">← 全部工具</a>
  <?php endif; ?>
  <?php get_template_part( 'section-heading', null, [
      'title' => $detail ? '哈希与加密' : '工具',
      'icon' => $detail ? 'fingerprint' : 'build',
      'subtitle' => $detail ? '输入内容仅在当前浏览器中处理' : '在浏览器中直接使用的小工具',
  ] ); ?>
  <?php if ( ! $detail ) : ?>
    <div class="tool-catalog">
      <a class="tool-card" href="<?php echo esc_url( em_tools_url( 'hash' ) ); ?>">
        <mdui-icon name="fingerprint" aria-hidden="true"></mdui-icon>
        <div>
          <h2>哈希与加密</h2>
          <p>计算 SHA-256、MD5 和 SM3 摘要，或使用 SM4 加密和解密文本。</p>
        </div>
        <mdui-icon name="arrow_forward" aria-hidden="true"></mdui-icon>
      </a>
    </div>
  <?php else : ?>
    <div class="tool-stage">
      <div id="tool-status" role="status">
        <mdui-circular-progress aria-label="工具加载中"></mdui-circular-progress>
        <span hidden>工具加载时间较长，请稍候或独立打开。</span>
      </div>
      <iframe title="哈希与加密工具" id="tool-frame" src="<?php echo esc_url( get_theme_file_uri( '/tools.html' ) ); ?>#panel"></iframe>
    </div>
    <a class="section-link" href="<?php echo esc_url( get_theme_file_uri( '/tools.html' ) ); ?>" target="_blank" rel="noopener">独立打开 <mdui-icon name="open_in_new"></mdui-icon></a>
  <?php endif; ?>
</main>
<?php get_footer(); ?>
