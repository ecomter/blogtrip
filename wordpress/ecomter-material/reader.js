// Measure in layout coordinates so the mobile sheet's entrance scale is ignored.
function positionChapter(list) {
  if (!list) return;
  let item=list.querySelector('[aria-current]')?.parentElement;
  if (item?.hidden) item=list.querySelector('[data-group="'+item.dataset.parent+'"]');
  if (!item) return;
  list.style.setProperty('--chapter-y',item.offsetTop+'px');
  list.style.setProperty('--chapter-height',item.offsetHeight+'px');
}

function mountFootnotes(content,signal) {
  if (!HTMLElement.prototype.showPopover) return;
  let popup,trigger;
  function clear() {
    popup?.remove();
    trigger?.setAttribute('aria-expanded','false');
    popup=trigger=null;
  }
  function place() {
    if (!popup) return;
    const r=trigger.getBoundingClientRect();
    if (r.bottom<0 || r.top>innerHeight) return clear();
    const w=popup.offsetWidth,h=popup.offsetHeight;
    const x=Math.max(10,Math.min(innerWidth-w-10,r.left+r.width/2-w/2));
    const y=r.bottom+h+16<innerHeight ? r.bottom+8 : Math.max(8,r.top-h-8);
    popup.style.left=x+'px';
    popup.style.top=y+'px';
  }
  for (const ref of content.querySelectorAll('sup a[href*="#"],a[role="doc-noteref"]')) {
    if (ref.origin!==location.origin || ref.pathname!==location.pathname || ref.search!==location.search) continue;
    let note;
    try { note=document.getElementById(decodeURIComponent(ref.hash.slice(1))); } catch { continue; }
    if (!note || !content.contains(note) || !note.closest('.wp-block-footnotes,.footnotes,[role="doc-endnotes"],[role="doc-footnote"]')) continue;
    ref.classList.add('em-noteref');
    ref.setAttribute('aria-expanded','false');
    ref.setAttribute('aria-haspopup','dialog');
    ref.addEventListener('click',e=>{
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (trigger===ref) return clear();
      clear();
      trigger=ref;
      ref.setAttribute('aria-expanded','true');
      const box=popup=document.createElement('aside');
      box.popover='auto';
      box.className='em-footnote';
      box.setAttribute('role','dialog');
      box.setAttribute('aria-label','脚注 '+ref.textContent);
      const copy=note.cloneNode(true);
      copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
      copy.querySelectorAll('[role="doc-backlink"],a[href^="#"],.footnote-back-link').forEach(el=>el.remove());
      const close=document.createElement('button');
      close.type='button';
      close.textContent='×';
      close.setAttribute('aria-label','关闭脚注');
      close.onclick=()=>{clear();ref.focus({preventScroll:true});};
      box.append(close,...copy.childNodes);
      document.body.append(box);
      box.ontoggle=()=>{if (popup===box && !box.matches(':popover-open')) clear();};
      box.showPopover();
      place();
      close.focus({preventScroll:true});
    },{signal});
  }
  window.addEventListener('scroll',place,{passive:true,signal});
  window.addEventListener('resize',place,{signal});
  signal.addEventListener('abort',clear,{once:true});
}

function mountReader(signal) {
  const content = document.querySelector('.entry-content');
  if (!content || content.querySelector('.post-password-form')) return;
  mountMedia(content,signal);
  mountFootnotes(content,signal);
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
    list.className='chapter-list';
    let parent;
    headings.forEach((h,i) => {
      let id = 'section-' + (i + 1);
      while (document.getElementById(id)) id += '-';
      if (!h.id) h.id = id;
      const item = document.createElement('li');
      if (h.tagName === 'H3') item.className = 'subsection';
      const a = document.createElement('a');
      a.href = '#' + encodeURIComponent(h.id);
      a.dataset.chapter = '';
      a.textContent = h.textContent.trim();
      links.push(a);
      item.append(a);
      if (h.tagName==='H2') {
        parent=item;
        item.dataset.group=i;
      } else if (parent) {
        item.dataset.parent=parent.dataset.group;
        if (!parent.querySelector('button')) {
          const fold=document.createElement('button');
          fold.type='button';
          fold.className='chapter-fold';
          fold.setAttribute('aria-expanded','true');
          fold.setAttribute('aria-label','切换子章节 · '+parent.firstChild.textContent);
          parent.append(fold);
        }
      }
      list.append(item);
    });
    document.addEventListener('click',e=>{
      const fold=e.target.closest('.chapter-list .chapter-fold');
      if (!fold) return;
      const group=fold.parentElement.dataset.group;
      const hide=fold.getAttribute('aria-expanded')==='true';
      for (const menu of document.querySelectorAll('.chapter-list')) {
        menu.querySelector('[data-group="'+group+'"] button')?.setAttribute('aria-expanded',String(!hide));
        menu.querySelectorAll('[data-parent="'+group+'"]').forEach(row=>row.hidden=hide);
        positionChapter(menu);
      }
    },{signal});
    toc.append(title, list);
    const track=new ResizeObserver(()=>positionChapter(list));
    track.observe(list);
    signal.addEventListener('abort',()=>track.disconnect(),{once:true});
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
    const threshold = 112;
    for (let i=0;i<headings.length;i++) {
      if (!headings[i].getClientRects().length) continue;
      if (headings[i].getBoundingClientRect().top > threshold) break;
      index = i;
    }
    const selected = headings.findIndex(h=>h.hasAttribute('data-arriving'));
    if (selected >= 0) index = selected;
    if (current !== index) {
      links[current]?.removeAttribute('aria-current');
      links[index].setAttribute('aria-current', 'location');
      current = index;
      positionChapter(links[index].closest('ol'));
      const toc = links[index].closest('.story-toc');
      if (!links[index].parentElement.hidden && toc.open && toc.scrollHeight > toc.clientHeight) {
        const delta = links[index].getBoundingClientRect().top - toc.getBoundingClientRect().top;
        if (delta < 8 || delta > toc.clientHeight-56) toc.scrollTop += delta-toc.clientHeight/2;
      }
    }
  };
  content.addEventListener('em-chapter', update, {signal});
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
      pane.addEventListener('em-reveal',()=>activate(i),{signal});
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
  const gallery=[];
  for (const image of content.querySelectorAll('img')) {
    if (image.closest('button,.wp-lightbox-container,.emoji,.wp-smiley,[role=button]')) continue;
    const link = image.closest('a');
    if (link && !/\.(png|jpe?g|gif|avif|webp|svg)$/i.test(link.pathname)) continue;
    if (link && !["http:","https:"].includes(link.protocol)) continue;
    const index=gallery.push({image,link})-1;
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
      openImage(gallery,index,signal);
    },{signal});
  }
}

// Translate in viewport pixels and scale around the image centre. The layout
// remains at the fitted size throughout a gesture, including on mobile.
function openImage(gallery,index,signal) {
  const dialog = document.createElement('dialog');
  dialog.className = 'em-viewer';
  dialog.setAttribute('aria-label','图片查看器');
  dialog.innerHTML = '<div><button type="button">放大</button><button type="button">关闭</button></div><section><img draggable="false" alt=""></section><p></p>';
  const [zoom,close] = dialog.querySelectorAll('button');
  const area = dialog.querySelector('section');
  const large = area.firstElementChild;
  let {image,link}=gallery[index];
  const count=document.createElement('span');
  count.setAttribute('aria-live','polite');
  if (gallery.length>1) {
    zoom.after(count);
    for (const [delta,label] of [[-1,'上一张'],[1,'下一张']]) {
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label',label);
      button.textContent=delta<0?'‹':'›';
      close.before(button);
      bindControl(button,()=>navigate(delta));
    }
  }
  function render() {
    count.textContent=(index+1)+' / '+gallery.length;
    large.alt=image.alt;
    large.src=image.currentSrc || image.src;
    dialog.querySelector('p').textContent=image.closest('figure,.wp-caption')?.querySelector('figcaption,.wp-caption-text')?.textContent || image.alt;
  }
  render();
  const motion = () => !matchMedia('(prefers-reduced-motion:reduce)').matches &&
    !['off','light'].includes(document.documentElement.dataset.motion);
  const easing = 'cubic-bezier(.2,.8,.2,1)';
  const clamp = (v,max)=>Math.min(max,Math.max(-max,v));
  const points = new Map();
  let scale=1, x=0, y=0, frame, tween, closing=false;
  let width,height,limitX,limitY,cx,cy;
  function measure() {
    const r = area.getBoundingClientRect();
    cx=r.left+r.width/2;
    cy=r.top+r.height/2;
    width=large.offsetWidth;
    height=large.offsetHeight;
    limitX=r.width;
    limitY=r.height;
  }
  function transform() {
    return 'translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
  }
  function thumbnail() {
    const r=image.getBoundingClientRect();
    return 'translate3d('+(r.left+r.width/2-cx)+'px,'+(r.top+r.height/2-cy)+'px,0) scale('+
      r.width/width+','+r.height/height+')';
  }
  function paint() {
    frame=0;
    large.style.transform=transform();
    dialog.classList.toggle('expanded',scale>1);
    if (zoom.dataset.expanded===String(scale>1)) return;
    zoom.dataset.expanded=String(scale>1);
    zoom.textContent=scale>1?'还原':'放大';
  }
  function move(s,tx,ty,duration=0) {
    scale=s;
    x=clamp(tx,Math.max(0,(width*s-limitX)/2));
    y=clamp(ty,Math.max(0,(height*s-limitY)/2));
    if (!duration && !tween) {
      if (!frame) frame=requestAnimationFrame(paint);
      return;
    }
    const from=getComputedStyle(large).transform;
    tween?.cancel();
    tween=null;
    cancelAnimationFrame(frame);
    paint();
    if (duration && motion()) {
      tween=large.animate([{transform:from},{transform:transform()}],{duration,easing});
      tween.onfinish=()=>{ tween=null; };
    }
  }
  function adjust(next,px,py,dx=0,dy=0,duration=0) {
    const s=Math.min(6,Math.max(1,next));
    move(s,px-(px-x)*s/scale+dx,py-(py-y)*s/scale+dy,duration);
  }
  function toggle(px=0,py=0) {
    adjust(scale>1?1:2.5,px,py,0,0,280);
  }
  function finish() {
    cancelAnimationFrame(frame);
    tween?.cancel();
    observer.disconnect();
    signal.removeEventListener('abort',finish);
    dialog.close();
    dialog.remove();
  }
  function dismiss() {
    if (closing) return;
    closing=true;
    if (!motion() || !width || !height) return finish();
    const from=getComputedStyle(large).transform;
    tween?.cancel();
    dialog.classList.add('leaving');
    const rect=image.getBoundingClientRect();
    const visible=rect.bottom>0 && rect.top<innerHeight && rect.width && rect.height;
    const end=visible ? {transform:thumbnail()} : {transform:from,opacity:0};
    large.animate([{transform:from},end],{duration:210,easing,fill:'forwards'}).finished.then(finish,finish);
  }
  dialog.oncancel=e=>{e.preventDefault();dismiss();};
  // Touch browsers can suppress the synthesized click following a pinch.
  function bindControl(button,action) {
    let lastTap=-Infinity;
    button.onpointerup=e=>{
      if (e.pointerType!=='touch' || !e.isPrimary ||
          document.elementFromPoint(e.clientX,e.clientY)!==button) return;
      lastTap=performance.now();
      action();
    };
    button.onclick=e=>{
      if (!e.detail || performance.now()-lastTap>500) action();
    };
  }
  bindControl(close,dismiss);
  bindControl(zoom,()=>toggle());
  large.ondblclick=e=>{
    if (performance.now()-lastTouch>500) toggle(e.clientX-cx,e.clientY-cy);
  };
  dialog.onclick=e=>{ if (e.target===dialog || e.target===area) dismiss(); };
  dialog.onkeydown=e=>{
    const pan={ArrowLeft:[72,0],ArrowRight:[-72,0],ArrowUp:[0,72],ArrowDown:[0,-72]}[e.key];
    if (pan && pan[0] && scale===1 && gallery.length>1) navigate(-Math.sign(pan[0]));
    else if (pan) move(scale,x+pan[0],y+pan[1],160);
    else if (['+','=','-','0'].includes(e.key)) adjust(e.key==='0'?1:scale*(e.key==='-' ? .8 : 1.25),0,0,0,0,280);
    else return;
    e.preventDefault();
  };
  area.addEventListener('wheel',e=>{
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const delta=clamp(e.deltaY*(e.deltaMode?16:1),120);
    adjust(scale*Math.exp(-delta*.0025),e.clientX-cx,e.clientY-cy,0,0,135);
  },{passive:false});
  let tap, start, swipe, lastTouch=-Infinity, request=0;
  function navigate(delta) {
    if (closing || points.size) return;
    const next=(index+delta+gallery.length)%gallery.length;
    const id=++request;
    const target=gallery[next].image;
    const preview=new Image();
    preview.src=target.currentSrc || target.src;
    // Keep the current frame visible while a lazy-loaded neighbour decodes.
    move(1,0,0,160);
    preview.decode().then(()=>{
      if (id!==request || !dialog.open || closing || points.size || scale!==1) return;
      index=next;
      ({image,link}=gallery[index]);
      tap=null;
      tween?.cancel();
      tween=null;
      render();
      measure();
      if (motion()) {
        tween=large.animate([{opacity:.25,transform:'translateX('+delta*54+'px)'},{opacity:1,transform:transform()}],{duration:245,easing});
        tween.onfinish=()=>{ tween=null; };
      }
      loadFull();
    }).catch(()=>{ if (id===request) count.textContent='加载失败'; });
  }
  function gesture() {
    const [a,b=a]=points.values();
    return {x:(a.x+b.x)/2-cx,y:(a.y+b.y)/2-cy,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  large.onpointerdown=e=>{
    if (closing || e.button!==0 || points.size>=2) return;
    // Take over at the displayed scale if a gesture interrupts a zoom.
    if (tween && scale>1) {
      const matrix=new DOMMatrixReadOnly(getComputedStyle(large).transform);
      move(matrix.a,matrix.e,matrix.f);
    }
    large.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    start=points.size===1 ? {x:e.clientX,y:e.clientY,time:performance.now()} : null;
    if (!start) {
      tap=null;
      if (swipe) move(1,0,0);
    }
    swipe=start && scale===1 ? {...start} : null;
  };
  large.onpointermove=e=>{
    if (!points.has(e.pointerId) || closing) return;
    const before=gesture();
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (start && Math.hypot(e.clientX-start.x,e.clientY-start.y)>6) start=null;
    if (swipe && !start && scale===1) {
      const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
      swipe.axis ||= Math.abs(dx)>Math.abs(dy)?'x':'y';
      tween?.cancel();
      tween=null;
      x=swipe.axis==='x' && gallery.length>1 ? dx*.75 : 0;
      y=swipe.axis==='y' ? Math.max(0,dy)*.8 : 0;
      if (!frame) frame=requestAnimationFrame(paint);
      return;
    }
    const after=gesture();
    if (scale>1 || points.size===2) adjust(scale*after.d/before.d,before.x,before.y,after.x-before.x,after.y-before.y);
  };
  large.onpointerup=e=>{
    points.delete(e.pointerId);
    const drag=swipe;
    swipe=null;
    if (drag && drag.axis && scale===1) {
      tap=null;
      if (y>Math.min(88,limitY*.15)) return dismiss();
      if (Math.abs(x)>Math.min(72,limitX*.15)) return navigate(-Math.sign(x));
      return move(1,0,0,180);
    }
    if (e.pointerType!=='touch') return;
    lastTouch=performance.now();
    if (!start || lastTouch-start.time>260) return;
    if (tap && lastTouch-tap.time<330 && Math.hypot(start.x-tap.x,start.y-tap.y)<32) {
      toggle(start.x-cx,start.y-cy);
      tap=null;
    } else tap=start;
  };
  large.onpointercancel=large.onlostpointercapture=e=>{
    if (!points.delete(e.pointerId)) return;
    if (swipe && scale===1) move(1,0,0,180);
    swipe=start=tap=null;
  };
  const observer=new ResizeObserver(()=>{
    if (closing) return;
    measure();
    if (scale>1 && !tween) move(scale,x,y);
  });
  signal.addEventListener('abort',finish,{once:true});
  document.body.append(dialog);
  dialog.showModal();
  close.focus({preventScroll:true});
  measure();
  observer.observe(area);
  observer.observe(large);
  if (motion() && width && height) {
    tween=large.animate([{transform:thumbnail()},{transform:transform()}],{duration:310,easing});
    tween.onfinish=()=>{ tween=null; };
  }
  loadFull();
  function loadFull() {
    const original=image;
    if ((link && link.href!==large.src) || (!link && image.srcset)) {
      const full=new Image();
      if (!link) {
        full.sizes='100vw';
        full.srcset=image.srcset;
      }
      full.src=link?.href || image.src;
      full.decode().then(()=>{
        if (image!==original || !dialog.open || closing) return;
        if (full.naturalWidth<=large.naturalWidth && !link) return;
        large.src=full.currentSrc || full.src;
      }).catch(()=>{});
    }
  }
}
