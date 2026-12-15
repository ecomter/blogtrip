<?php if ( post_password_required() ) return; ?>
<section id="comments">
  <?php if ( have_comments() ) : ?>
    <h2>评论</h2>
    <ol><?php wp_list_comments( [ 'style' => 'ol', 'avatar_size' => 32, 'short_ping' => true ] ); ?></ol>
    <?php the_comments_pagination(); ?>
  <?php endif; ?>
  <?php comment_form(); ?>
</section>
