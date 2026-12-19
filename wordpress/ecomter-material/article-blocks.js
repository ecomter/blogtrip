((wp) => {
  const h = wp.element.createElement;
  const {InnerBlocks, useBlockProps, PlainText} = wp.blockEditor;
  const base = {apiVersion:3, category:'design', supports:{html:false}};
  const tones = {info:'提示',warn:'警告',danger:'危险',ok:'成功',tip:'技巧'};
  wp.blocks.registerBlockType('em/notice',{
    ...base, title:'提示框', icon:'warning', keywords:['警告','技巧','注意','alert'],
    attributes:{tone:{type:'string',default:'info'}},
    edit({attributes:{tone},setAttributes}) {
      return h('div',useBlockProps({className:'em-note em-'+tone}),
        h('select',{'aria-label':'提示类型',value:tone,onChange:e=>setAttributes({tone:e.target.value})},
          Object.entries(tones).map(([value,label])=>h('option',{key:value,value},label))),
        h(InnerBlocks,{template:[['core/paragraph',{placeholder:'输入提示内容…'}]]}));
    },
    save({attributes:{tone}}) {
      return h('div',useBlockProps.save({className:'em-note em-'+tone}),
        h('strong',null,tones[tone]),h(InnerBlocks.Content));
    }
  });
  wp.blocks.registerBlockType('em/tab',{
    ...base,title:'单个选项',icon:'index-card',parent:['em/tabs'],
    attributes:{label:{type:'string',default:''}},
    edit({attributes:{label},setAttributes}) {
      return h('div',useBlockProps({className:'em-pane'}),
        h(PlainText,{value:label,placeholder:'选项名称',onChange:value=>setAttributes({label:value})}),
        h(InnerBlocks,{template:[['core/paragraph',{placeholder:'输入此选项的内容…'}]]}));
    },
    save({attributes:{label}}) {
      return h('div',useBlockProps.save({className:'em-pane'}),h('strong',null,label || '选项'),h(InnerBlocks.Content));
    }
  });
  wp.blocks.registerBlockType('em/tabs',{
    ...base,title:'选项卡',keywords:['tabs','标签页'],icon:'table-row-after',
    edit() {
      return h('div',useBlockProps({className:'em-tabs'}),
        h(InnerBlocks,{allowedBlocks:['em/tab'],template:[['em/tab',{label:'方案一'}],['em/tab',{label:'方案二'}]],
          renderAppender:InnerBlocks.ButtonBlockAppender}));
    },
    save() { return h('div',useBlockProps.save({className:'em-tabs'}),h(InnerBlocks.Content)); }
  });
})(window.wp);
