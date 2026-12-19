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

  for (const [name,label] of Object.entries({timeline:'时间轴',steps:'步骤条'})) {
    wp.blocks.registerBlockStyle('core/list',{name,label});
  }

  function address(value) {
    try {
      const url = new URL(value);
      if (['http:','https:'].includes(url.protocol)) return url;
    } catch {}
  }
  const {TextControl,PanelBody,ToggleControl} = wp.components;
  for (const [kind,title] of Object.entries({download:'下载卡片',preview:'链接预览卡片'})) {
    const type = 'em/'+kind;
    const download = kind === 'download';
    function card({url,label,description},props,editing) {
      const target = address(url);
      return h(editing || !target ? 'div' : 'a',
        {...props,href:!editing && target ? target.href : undefined},
        h('span',null,download ? '↓' : '↗'),
        h('div',null,h('strong',null,label || target?.hostname || title),
          description && h('div',null,description),
          h('small',null,(download ? '下载 · ' : '')+(target?.hostname || '请填写完整网址'))));
    }
    wp.blocks.registerBlockType(type,{
      ...base,title,icon:download ? 'download' : 'admin-links',
      attributes:Object.fromEntries(['url','label','description'].map(k=>[k,{type:'string',default:''}])),
      edit({attributes,setAttributes}) {
        return h('div',useBlockProps(),card(attributes,{className:'em-resource'},true),
          ...[['url','网址（http 或 https）'],['label','标题'],['description',download?'文件大小、版本等':'链接简介']].map(([key,label])=>
            h(TextControl,{key,label,value:attributes[key],onChange:value=>setAttributes({[key]:value})})));
      },
      save({attributes}) {
        return card(attributes,useBlockProps.save({className:'em-resource'}),false);
      }
    });
  }

  // Keep core/code serialization intact. Store presentation in supported CSS classes.
  function CodeOptions({attributes,setAttributes}) {
    const classes = (attributes.className || '').split(/\s+/).filter(Boolean);
    const get = prefix => (classes.find(c=>c.startsWith(prefix)) || '').slice(prefix.length);
    function change(prefix,value) {
      const next = classes.filter(c=>!c.startsWith(prefix));
      if (value) next.push(prefix+value);
      setAttributes({className:next.join(' ') || undefined});
    }
    return h(wp.blockEditor.InspectorControls,null,
      h(PanelBody,{title:'代码显示'},
        h(TextControl,{label:'语言（留空自动识别）',placeholder:'javascript',value:get('language-'),
          onChange:v=>change('language-',v.toLowerCase().replace(/[^a-z0-9_+-]/g,''))}),
        h(TextControl,{label:'高亮行',help:'例如 2,4-7',value:get('em-lines-').replaceAll('_',','),
          onChange:v=>change('em-lines-',v.replace(/[,，]/g,'_').replace(/[^0-9_-]/g,''))}),
        h(ToggleControl,{label:'默认折叠',checked:classes.includes('em-fold-code'),
          onChange:v=>change('em-fold-',v?'code':'')})));
  }
  function CodeEdit({Edit,props}) {
    return h(wp.element.Fragment,null,h(Edit,props),props.isSelected && h(CodeOptions,props));
  }
  wp.hooks.addFilter('editor.BlockEdit','em/code-options',Edit=>props=>
    props.name==='core/code' ? h(CodeEdit,{Edit,props}) : h(Edit,props));
})(window.wp);
