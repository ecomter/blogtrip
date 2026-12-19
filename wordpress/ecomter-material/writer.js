((wp) => {
  const { createElement: h, useMemo } = wp.element;
  const { useSelect, useDispatch } = wp.data;
  const { Button, TextareaControl, PanelBody } = wp.components;
  const Sidebar = wp.editor.PluginSidebar || wp.editPost.PluginSidebar;
  const plain = html => wp.richText.getTextContent(wp.richText.create({html: String(html || '')})).trim();

  function analyze(blocks) {
    const outline = [], issues = [], paragraphs = [];
    let count = 0, level = 1;
    function visit(block) {
      const { name, attributes: a, clientId: id } = block;
      const text = plain(a.content || a.value);
      count += (text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[\p{Script=Latin}\d]+|\p{L}/gu) || []).length;
      if (name === 'core/heading') {
        const depth = a.level || 2;
        outline.push({id, depth, text: text || '未命名标题'});
        if (!text || depth > level + 1 || depth === 1)
          issues.push({id, text: !text ? '补充小标题' : '检查标题层级 · ' + text});
        level = depth;
      }
      if (name === 'core/image' && !a.alt?.trim()) issues.push({id, text:'确认图片是否需要替代文本'});
      if (name === 'core/paragraph' && text) paragraphs.push(text);
      block.innerBlocks.forEach(visit);
    }
    blocks.forEach(visit);
    return {count, outline, issues, intro: Array.from(paragraphs.join(' ')).slice(0,120).join('')};
  }

  function Writer() {
    const {blocks, excerpt, title, selected, visual} = useSelect(select => {
      const editor = select('core/editor'), tree = select('core/block-editor');
      return {
        blocks: tree.getBlocks(), selected: tree.getSelectedBlockClientId(),
        excerpt: editor.getEditedPostAttribute('excerpt') || '',
        title: editor.getEditedPostAttribute('title') || '',
        visual: editor.getEditorMode?.() !== 'text'
      };
    }, []);
    const {editPost} = useDispatch('core/editor');
    const {selectBlock, insertBlocks} = useDispatch('core/block-editor');
    const {count, outline, issues, intro} = useMemo(() => analyze(blocks), [blocks]);
    const button = (label, onClick, props={}) => h(Button, {variant:'tertiary', onClick, ...props}, label);
    const panel = (label, ...children) => h(PanelBody, {title:label}, ...children);
    const jump = item => button(item.text, () => selectBlock(item.id, 0), {
      key:item.id, className:'em-jump', isPressed:selected === item.id,
      style:{paddingInlineStart: 10 + Math.max(0,(item.depth || 2)-2)*10}
    });
    function list(style) {
      const items = Array.from({length:3},()=>wp.blocks.createBlock('core/list-item'));
      insertBlocks([wp.blocks.createBlock('core/list',{ordered:style==='steps',className:'is-style-'+style},items)],blocks.length);
    }
    function append(headings) {
      const create = wp.blocks.createBlock;
      const batch = headings.flatMap(content => [
        create('core/heading',{content,level:2}), create('core/paragraph')
      ]);
      insertBlocks(batch, blocks.length);
    }
    return h(Sidebar, {name:'writer', title:'写作助手', icon:'edit'},
      !visual ? h('p',{className:'em-stats'},'切换到可视化编辑器后使用写作助手。') :
      h('div',{className:'em-writer'},
        h('div',{className:'em-stats'}, h('strong',null,count+' 字'),
          '约 '+Math.ceil(count/400)+' 分钟 · '+outline.length+' 个标题'),
        panel('文章大纲', outline.length ? outline.map(jump) : '添加小标题后，可在这里跳转。'),
        panel('追加到文末', h('div',{className:'em-patterns'},
          button('时间轴',()=>list('timeline')),
          button('步骤条',()=>list('steps')),
          button('下载卡片',()=>insertBlocks([wp.blocks.createBlock('em/download')],blocks.length)),
          button('链接预览',()=>insertBlocks([wp.blocks.createBlock('em/preview')],blocks.length)),
          button('警告框',()=>insertBlocks([wp.blocks.createBlock('em/notice',{tone:'warn'},[wp.blocks.createBlock('core/paragraph')])],blocks.length)),
          button('选项卡',()=>insertBlocks([wp.blocks.createBlock('em/tabs',{},['方案一','方案二'].map(label=>wp.blocks.createBlock('em/tab',{label},[wp.blocks.createBlock('core/paragraph')])))],blocks.length)),
          button('折叠内容',()=>insertBlocks([wp.blocks.createBlock('core/details')],blocks.length)),
          button('技术教程',()=>append(['准备工作','操作步骤','验证结果'])),
          button('排错笔记',()=>append(['问题现象','原因分析','解决方案','复盘'])),
          button('代码块',()=>insertBlocks([wp.blocks.createBlock('core/code')],blocks.length)))),
        panel('文章摘要', h(TextareaControl,{label:'摘要 · '+Array.from(excerpt).length+' 字',
          rows:4,value:excerpt,onChange:value=>editPost({excerpt:value}),
          placeholder:'留空时由主题自动提取'}),
          button('从正文提取前 120 字',()=>editPost({excerpt:intro}),{disabled:!!excerpt || !intro})),
        panel('发布前检查', !title.trim() && h('p',null,'请填写文章标题'),
          issues.map(jump), !issues.length && !!title.trim() && '标题层级和图片替代文本未发现问题。')
      ));
  }
  wp.plugins.registerPlugin('em-writer',{render:Writer,icon:'edit'});
})(window.wp);
