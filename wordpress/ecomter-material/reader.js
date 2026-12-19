function mountReader(signal) {
  const content = document.querySelector('.entry-content');
  if (!content || content.querySelector('.post-password-form')) return;
  mountMedia(content,signal);
  const bar = document.querySelector('.read-progress');
  if (!bar) return;
  const units = content.textContent.match(/[\p{Script=Han}]|[\p{L}\d]+?(?=[\p{Script=Han}]|[^\p{L}\d]|$)/gu)?.length || 0;
  const time = document.querySelector('.read-time');
  if (units) {
    time.append('约 ' + Math.ceil(units / 350) + ' 分钟');
    time.hidden = false;
  }
  for (const a of content.querySelectorAll('a[href]:not(.wp-block-button__link,.em-resource)')) {
    if (a.querySelector('img,svg') || !a.textContent.trim() || !/^https?:$/.test(a.protocol)) continue;
    a.classList.add('story-link');
    if (a.origin !== location.origin) a.classList.add('external');
    else if (a.hash && a.pathname === location.pathname && a.search === location.search) a.classList.add('jump');
  }
  const headings = [...content.querySelectorAll('h2,h3')].filter(h => h.textContent.trim());
  const links = [];
  if (headings.length >= 2) {
    const toc = document.createElement('details');
    toc.className = 'story-toc';
    const title = document.createElement('summary');
    title.textContent = '文章目录 · ' + headings.length + ' 节';
    const list = document.createElement('ol');
    headings.forEach((h,i) => {
      let id = 'section-' + (i + 1);
      while (document.getElementById(id)) id += '-';
      if (!h.id) h.id = id;
      const item = document.createElement('li');
      if (h.tagName === 'H3') item.className = 'subsection';
      const a = document.createElement('a');
      a.href = '#' + encodeURIComponent(h.id);
      a.textContent = h.textContent.trim();
      links.push(a);
      item.append(a);
      list.append(item);
    });
    toc.append(title, list);
    content.before(toc);
    const desktop = matchMedia('(min-width: 1080px)');
    const fit = () => { toc.open = desktop.matches; };
    desktop.addEventListener('change', fit, {signal});
    fit();
    if (location.hash) headings.find(h => '#' + encodeURIComponent(h.id) === location.hash)?.scrollIntoView();
  }
  mountArticleTabs(content,signal);
  let current = -1;
  const update = () => {
    const end = Math.min(document.documentElement.scrollHeight - innerHeight, content.getBoundingClientRect().bottom + scrollY - innerHeight * .45);
    bar.style.transform = 'scaleX(' + (end > 0 ? Math.min(1,Math.max(0,scrollY / end)) : 0) + ')';
    if (!links.length) return;
    let index = 0;
    headings.forEach((h,i) => { if (h.getBoundingClientRect().top <= Math.max(120, innerHeight * .2)) index = i; });
    if (current !== index) {
      links[current]?.removeAttribute('aria-current');
      links[index].setAttribute('aria-current', 'location');
      current = index;
    }
  };
  addEventListener('scroll', update, {passive:true,signal});
  addEventListener('resize', update, {signal});
  const observer = new ResizeObserver(update);
  observer.observe(content.closest('article'));
  signal.addEventListener('abort', () => observer.disconnect(), {once:true});
  update();
}

function addCopyButton(code) {
  const raw = code.textContent;
  const fold = document.createElement('button');
  fold.className = 'copy-code em-fold';
  fold.type = 'button';
  function toggle(closed) {
    code.hidden = closed;
    fold.textContent = closed ? '展开' : '折叠';
    fold.setAttribute('aria-expanded',String(!closed));
  }
  toggle(code.parentElement.classList.contains('em-fold-code'));
  fold.onclick = () => toggle(!code.hidden);
  code.before(fold);
  const pre = code.parentElement;
  pre.dataset.syntax ||= 'Text';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'copy-code';
  btn.setAttribute('aria-live','polite');
  btn.textContent = '复制代码';
  let reset;
  btn.onclick = async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(raw);
      btn.textContent = '✓ 已复制';
    } catch {
      toggle(false);
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      btn.textContent = '请手动复制';
    }
    reset = setTimeout(() => { btn.textContent = '复制代码'; }, 2200);
  };
  pre.prepend(btn);
}

function highlightBlocks(content) {
  hljs.registerLanguage('wincli', () => ({
    case_insensitive: true,
    contains: [
      {scope:'comment', begin:/^\s*(?:rem\b|::)/, end:/$/},
      {scope:'built_in', match:/^\s*[\w.-]+/},
      {scope:'attr', match:/(?:\/|--?)[\w-]+/},
      hljs.QUOTE_STRING_MODE, hljs.NUMBER_MODE
    ]
  }));
  for (const code of content.querySelectorAll('pre > code')) {
    const pre = code.parentElement;
    const classes = code.className + ' ' + pre.className;
    if (/\b(nohighlight|no-highlight)\b/.test(classes)) continue;
    const raw = code.textContent;
    const sample = raw.trimStart();
    let lang = classes.match(/(?:lang(?:uage)?-)([\w#+-]+)/i)?.[1]?.toLowerCase();
    if (!lang) {
      if (/^(?:shutdown|dism|sfc|winget|ipconfig|bcdedit|netsh|chkdsk|cmd)(?:\.exe)?\b/im.test(sample)) lang = 'wincli';
      else if (/^<[\w!?]/.test(sample)) lang = 'xml';
      else if (/^(?:[a-z]+-[a-z]+|\$\w+\s*=)/i.test(sample)) lang = 'powershell';
      else if (/^(?:#|curl |npm |npx |sudo |git |hexo |yarn )/m.test(sample)) lang = 'bash';
      else if (/^(?:\{|\[)?\s*"[^"]+"\s*:/.test(sample)) lang = 'json';
      else lang = 'plaintext';
    }
    if (['cmd','bat','batch','dos'].includes(lang)) lang = 'wincli';
    const label = lang;
    if (!hljs.getLanguage(lang)) lang = 'plaintext';
    if (!code.childElementCount) {
      code.innerHTML = hljs.highlight(raw, {language:lang,ignoreIllegals:true}).value;
    }
    pre.dataset.syntax = lang === 'wincli' ? 'Windows CMD' : label === 'plaintext' ? 'Text' : label.toUpperCase();
  }
}

function mountLikes(signal) {
  const button = document.querySelector('.post-like');
  if (!button) return;
  const { post, url, nonce } = button.dataset;
  const message = button.parentElement.querySelector('.like-message');
  const storageKey = 'em-like-' + post;
  let key;
  try {
    key = localStorage.getItem(storageKey);
    if (!/^[a-f0-9]{32}$/.test(key)) {
      key = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('');
      localStorage.setItem(storageKey, key);
    }
  } catch {
    message.textContent = '请允许浏览器保存本站数据后再试。';
    return;
  }
  let pending = false;
  async function update(intent) {
    if (pending) return;
    pending = true;
    button.disabled = true;
    message.textContent = '';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(url, {
        method:'POST', signal:controller.signal,
        body:new URLSearchParams({action:'em_post_like',post_id:post,key,nonce,intent})
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error();
      const {liked,count} = result.data;
      button.setAttribute('aria-pressed', String(liked));
      button.querySelector('mdui-icon').name = liked ? 'favorite' : 'favorite_border';
      button.querySelector('span').textContent = liked ? '已喜欢' : '喜欢';
      button.querySelector('strong').textContent = count;
    } catch {
      message.textContent = '暂时无法同步喜欢状态，请刷新后重试。';
    } finally {
      clearTimeout(timer);
      pending = false;
      button.disabled = false;
    }
  }
  button.onclick = () => update(button.getAttribute('aria-pressed') === 'true' ? 'unlike' : 'like');
  window.addEventListener('pageshow', event => { if (event.persisted) update('read'); }, {signal});
  update('read');
}

function mountArticleTabs(content,signal) {
  content.querySelectorAll('.em-tabs').forEach((group,n) => {
    const panes = [...group.querySelectorAll(':scope > .em-pane')];
    if (!panes.length || group.querySelector(':scope > .em-tablist')) return;
    const list = document.createElement('div');
    list.className = 'em-tablist';
    list.setAttribute('role','tablist');
    list.setAttribute('aria-label','内容切换 '+(n+1));
    group.prepend(list);
    function activate(index) {
      panes.forEach((pane,i) => {
        pane.hidden = index !== i;
        list.children[i].tabIndex = pane.hidden ? -1 : 0;
        list.children[i].setAttribute('aria-selected',String(!pane.hidden));
      });
    }
    panes.forEach((pane,i) => {
      const label = pane.querySelector(':scope > strong');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label?.textContent.trim() || '选项 '+(i+1);
      if (label) label.hidden = true;
      pane.id ||= 'em-pane-'+n+'-'+i;
      pane.tabIndex = 0;
      pane.setAttribute('role','tabpanel');
      button.id = pane.id+'-tab';
      button.setAttribute('role','tab');
      button.setAttribute('aria-controls',pane.id);
      pane.setAttribute('aria-labelledby',button.id);
      button.onclick = () => activate(i);
      button.onkeydown = e => {
        const next = {ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:panes.length-1}[e.key];
        if (next === undefined) return;
        e.preventDefault();
        const index = (next+panes.length)%panes.length;
        activate(index);
        list.children[index].focus();
      };
      list.append(button);
    });
    function reveal() {
      const index = panes.findIndex(pane => pane.querySelector(':target') || pane.matches(':target'));
      if (index >= 0) {
        activate(index);
        group.querySelector(':target')?.scrollIntoView();
      }
    }
    activate(0);
    reveal();
    window.addEventListener('hashchange',reveal,{signal});
  });
}

// Reopen syntax spans across line breaks without parsing code as HTML.
function numberLines(code) {
  const ranges = (code.parentElement.className.match(/\bem-lines-([\d_-]+)/)?.[1] || '')
    .split('_').map(part=>part.split('-').map(Number));
  const output = document.createDocumentFragment();
  let line, number = 0;
  function start() {
    line = document.createElement('span');
    line.className = 'em-line';
    line.dataset.number = ++number;
    if (ranges.some(([a,b=a])=>a<=number && number<=b)) line.classList.add('em-mark');
    output.append(line);
  }
  start();
  const walker = document.createTreeWalker(code,NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parents = [];
    for (let p=node.parentElement;p!==code;p=p.parentElement) parents.push(p);
    node.data.split('\n').forEach((part,i)=>{
      if (i) { output.append('\n'); start(); }
      if (!part) return;
      let child = document.createTextNode(part);
      for (const parent of parents) {
        const wrapper = parent.cloneNode(false);
        wrapper.append(child);
        child = wrapper;
      }
      line.append(child);
    });
  }
  code.replaceChildren(output);
}

function mountMedia(content,signal) {
  if (content.dataset.mediaReady) return;
  content.dataset.mediaReady = "1";
  const codes = [...content.querySelectorAll('pre > code:only-child')];
  codes.forEach(addCopyButton);
  if (codes.length) loadSyntax().then(()=>{
    if (!signal.aborted) highlightBlocks(content);
  }).catch(()=>{}).finally(()=>{
    if (!signal.aborted) codes.forEach(numberLines);
  });
  for (const card of content.querySelectorAll("a.em-resource")) {
    const domain = card.querySelector("small");
    if (domain) domain.textContent = (card.classList.contains("wp-block-em-download") ? "下载 · " : "") + card.hostname;
  }
  for (const a of content.querySelectorAll('a.wp-block-em-download')) {
    if (a.origin === location.origin) a.download = '';
  }
  for (const image of content.querySelectorAll('img')) {
    if (image.closest('button,.wp-lightbox-container,.emoji,.wp-smiley,[role=button]')) continue;
    const link = image.closest('a');
    if (link && !/\.(png|jpe?g|gif|avif|webp|svg)$/i.test(link.pathname)) continue;
    if (link && !["http:","https:"].includes(link.protocol)) continue;
    const trigger = link || image;
    if (!link) {
      image.tabIndex = 0;
      image.setAttribute('role','button');
      image.setAttribute('aria-label','放大查看 '+image.alt);
      image.onkeydown = e=>{
        if (['Enter',' '].includes(e.key)) { e.preventDefault(); image.click(); }
      };
    }
    trigger.setAttribute('aria-haspopup','dialog');
    image.classList.add('em-zoomable');
    trigger.addEventListener('click',e=>{
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      const dialog = document.createElement('dialog');
      dialog.className = 'em-viewer';
      dialog.setAttribute('aria-label','图片查看器');
      dialog.innerHTML = '<div><button type="button">放大</button><button type="button">关闭</button></div><section><img alt=""></section><p></p>';
      const [zoom,close] = dialog.querySelectorAll('button');
      const large = dialog.querySelector('img');
      large.alt = image.alt;
      large.src = link?.href || image.currentSrc || image.src;
      large.onerror = () => { large.onerror=null; large.src=image.src; };
      dialog.querySelector('p').textContent = image.closest('figure,.wp-caption')?.querySelector('figcaption,.wp-caption-text')?.textContent || image.alt;
      const area = large.parentElement;
      function resize(x=.5,y=.5) {
        const width = large.offsetWidth;
        const expanded = dialog.classList.toggle('expanded');
        zoom.textContent = expanded ? '还原' : '放大';
        if (expanded) {
          large.style.width = width*2+'px';
          area.scrollTo(large.offsetWidth*x-area.clientWidth/2,large.offsetHeight*y-area.clientHeight/2);
        } else large.style.width = '';
      }
      zoom.onclick = ()=>resize();
      large.ondblclick = ev=>resize(ev.offsetX/large.width,ev.offsetY/large.height);
      close.onclick = ()=>dialog.close();
      dialog.onclick = ev=>{ if (ev.target===dialog || ev.target===area) dialog.close(); };
      const cleanup = ()=>dialog.close();
      signal.addEventListener('abort',cleanup,{once:true});
      dialog.onclose = ()=>{ signal.removeEventListener('abort',cleanup); dialog.remove(); };
      document.body.append(dialog);
      dialog.showModal();
      close.focus();
    });
  }
}
