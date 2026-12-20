<?php
defined( 'ABSPATH' ) || exit;
$project = em_project_info();
get_header();
?>
<main class="reading" lang="zh-CN">
  <nav class="tool-trail" aria-label="面包屑">
    <a href="<?php echo esc_url( home_url( '/' ) ); ?>">首页</a><span aria-hidden="true">/</span>
    <span aria-current="page"><?php echo esc_html( $project['title'] ); ?></span>
  </nav>
  <?php get_template_part( 'section-heading', null, [
      'title' => $project['title'] . ' 简易工具箱', 'icon' => 'widgets', 'subtitle' => 'Windows · eComter',
  ] ); ?>
  <p><?php echo esc_html( $project['summary'] ); ?></p>
  <nav class="tool-more project-links" aria-label="下载与项目资料">
    <?php foreach ( $project['links'] as $label => $link ) : ?>
      <a href="<?php echo esc_url( $link ); ?>" target="_blank" rel="noopener"><?php echo esc_html( $label ); ?> ↗</a>
    <?php endforeach; ?>
  </nav>
  <?php foreach ( $project['features'] as [ $name, $text ] ) : ?>
    <section class="tool-guide">
      <h2><?php echo esc_html( $name ); ?></h2>
      <p><?php echo esc_html( $text ); ?></p>
    </section>
  <?php endforeach; ?>
  <a class="section-link" href="<?php echo esc_url( em_tools_url() ); ?>">浏览在线工具 →</a>
</main>
<?php get_footer(); ?>
