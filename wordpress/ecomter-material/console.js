wp.customize.bind('ready', () => {
  const panel = wp.customize.panel('em_console');
  if (!panel) return;
  const keys = Object.keys(emDefaults);
  const field = key => wp.customize('em_console_'+key);
  const tools = document.createElement('li');
  tools.className = 'em-transfer';
  tools.innerHTML = '<strong>设置备份</strong><p>仅包含控制台选项和图片地址。导入或重置后，请检查预览再发布。</p><button type="button">导出</button> <button type="button">导入</button> <button type="button">恢复默认</button><input type="file" accept=".json" hidden><p role="status"></p>';
  const [save,load,reset] = tools.querySelectorAll('button');
  const input = tools.querySelector('input');
  const status = tools.querySelector('[role=status]');
  panel.expanded.bind(open => {
    if (open) panel.contentContainer.append(tools);
  });
  panel.contentContainer.append(tools);
  save.onclick = () => {
    const values = Object.fromEntries(keys.map(key=>[key,field(key).get()]));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({format:'em-settings-v1',values},null,2)],{type:'application/json'}));
    a.download = 'ecomter-settings.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  function apply(values) {
    keys.forEach(key=>field(key).set(values[key]));
    status.textContent = '已载入预览，请检查并发布。';
  }
  reset.onclick = () => {
    if (confirm('将全部控制台选项恢复为默认值？建议先导出备份。')) apply(emDefaults);
  };
  load.onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    try {
      if (file.size>524288) throw Error();
      const {format,values} = JSON.parse(await file.text());
      if (format!=='em-settings-v1' || !keys.every(k=>typeof values[k]===typeof emDefaults[k])) throw Error();
      if (confirm('用此备份替换当前预览设置？')) apply(values);
    } catch { status.textContent='无法导入，请选择完整的控制台 JSON 备份。'; }
  };
});

// Keep the Customizer setting as plain text for portable backups.
wp.customize.bind('ready', () => {
  const layouts = {
    projects:['项目名称','简介','按钮文字','项目网址','源码网址'],
    menu:['菜单文字','内置标识或完整网址'],
    social:['平台名称','完整网址']
  };
  for (const [key,labels] of Object.entries(layouts)) {
    wp.customize.control('em_console_'+key, control => {
      control.deferred.embedded.done(() => {
        const original = control.container.find('textarea')[0];
        if (!original) return;
        const box = document.createElement('div');
        box.className = 'em-rows';
        const hint = document.createElement('p');
        hint.textContent = key==='menu' ? '内置标识可填 center、articles、tools、friends、about。友链及关于需有对应公开页面。' :
          key==='projects' ? '末尾字段可选，删除全部项目可隐藏此栏目。' : '同时显示在页脚和手机抽屉。';
        const rows = document.createElement('div');
        function button(text,fn) {
          const btn = document.createElement('button');
          btn.type='button';
          btn.textContent=text;
          btn.onclick=fn;
          return btn;
        }
        function sync() {
          const value = [...rows.children].map(row=>[...row.querySelectorAll('input')].map(input=>input.value.trim()).join(' | ')).join('\n');
          control.setting.set(value);
        }
        function add(values) {
          const row=document.createElement('fieldset');
          labels.forEach((name,i)=>{
            const label=document.createElement('label');
            label.textContent=name;
            const input=document.createElement('input');
            input.type='text';
            input.value=values[i] || '';
            input.oninput=()=>{
              if (!input.matches(':focus')) return;
              input.value=input.value.replaceAll('|','｜');
              sync();
            };
            label.append(input);
            row.append(label);
          });
          row.append(button('上移',()=>{
            if (row.previousElementSibling) rows.insertBefore(row,row.previousElementSibling);
            sync();
          }),button('下移',()=>{
            if (row.nextElementSibling) rows.insertBefore(row.nextElementSibling,row);
            sync();
          }),button('删除',()=>{
            row.remove();
            sync();
          }));
          rows.append(row);
        }
        function render(value) {
          if (rows.contains(document.activeElement) && document.activeElement.tagName==="INPUT") return;
          rows.replaceChildren();
          for (const line of value.split('\n').filter(s=>s.trim())) add(line.split('|').map(s=>s.trim()));
        }
        box.append(hint,rows,button('＋ 添加一项',()=>{
          add([]);
          rows.lastElementChild.querySelector('input').focus();
        }));
        original.hidden=true;
        control.container.find('.customize-control-description').hide();
        control.container[0].append(box);
        render(control.setting.get());
        control.setting.bind(render);
      });
    });
  }
});
