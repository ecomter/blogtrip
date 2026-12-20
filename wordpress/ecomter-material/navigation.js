const navigationScript = new URL(document.currentScript.src);
const themeBase = new URL('.', navigationScript);
const shareModule = new URL('share.js',themeBase);
shareModule.search = navigationScript.search;
let syntax;
function loadScript(file) {
  return new Promise((resolve,reject) => {
    const script = document.createElement('script');
    const url = new URL(file,themeBase);
    url.search = navigationScript.search;
    script.src = url;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}
let reader;
function loadReader() {
  if (window.mountReader) return Promise.resolve();
  return reader ||= loadScript('reader.js').catch(err=>{reader=null; throw err;});
}
function loadSyntax() {
  return syntax ||= loadScript('highlight.min.js').then(() => loadScript('powershell.min.js')).catch(err => {
    syntax = null;
    throw err;
  });
}

(() => {
  const bar = document.querySelector('.site-bar');
  const nav = bar.querySelector('nav');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const intensity = () => reduced.matches ? 'off' : document.documentElement.dataset.motion || 'full';
  const running = new Set();
  function cancelMotion() {
    for (const animation of running) animation.cancel();
    running.clear();
  }
  reduced.addEventListener('change',cancelMotion);
  window.addEventListener('em-motion-change',cancelMotion);
  function play(el,frames,duration,delay=0,easing='cubic-bezier(.16,.82,.2,1)') {
    if (!el?.animate) return;
    const animation = el.animate(frames,{duration,delay,easing,fill:'backwards'});
    running.add(animation);
    animation.onfinish = animation.oncancel = () => running.delete(animation);
    return animation;
  }

  function anchorDialog(dialog,button) {
    if (intensity()!=='full') return;
    const origin=button.getBoundingClientRect();
    const box=dialog.getBoundingClientRect();
    const x=origin.left+origin.width/2-box.left;
    const y=origin.top+origin.height/2-box.top;
    dialog.style.transformOrigin=x+'px '+y+'px';
    if (dialog!==finder) play(dialog,[{opacity:0,transform:'scale(.86)'},{opacity:1,transform:'scale(1)'}],270);
  }

  // Capture the card before replacing main. Animate the real heading so selection
  // and accessibility never depend on a temporary copy of the text.
  function titleSource(link) {
    const title = link?.querySelector('h3');
    if (!title || intensity() !== 'full') return;
    const rect = title.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < innerHeight) {
      return {rect,card:link.getBoundingClientRect(),size:parseFloat(getComputedStyle(title).fontSize)};
    }
  }
  function arrive(main,direction,source) {
    if (intensity() === 'off') return;
    if (intensity() === 'light') {
      play(main,[{opacity:.55},{opacity:1}],130);
      return;
    }
    const title = main.querySelector('.story-head h1');
    if (title && source) {
      const rect = title.getBoundingClientRect();
      const head=title.closest('.story-head');
      const dest=head.getBoundingClientRect();
      const card=source.card;
      if (dest.width && dest.height) {
        const layer=document.createElement('div');
        layer.className='em-card-transition';
        layer.setAttribute('aria-hidden','true');
        Object.assign(layer.style,{left:dest.left+'px',top:dest.top+'px',width:dest.width+'px',height:dest.height+'px'});
        document.body.append(layer);
        const from='translate('+(card.left-dest.left)+'px,'+(card.top-dest.top)+'px) scale('+card.width/dest.width+','+card.height/dest.height+')';
        const animation=play(layer,[{transform:from,opacity:.72},{transform:'none',opacity:0}],390);
        if (animation) animation.finished.then(()=>layer.remove(),()=>layer.remove());
        else layer.remove();
      }
      const scale = source.size / parseFloat(getComputedStyle(title).fontSize);
      const dx = source.rect.left - rect.left, dy = source.rect.top - rect.top;
      play(title,[
        {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',transformOrigin:'0 0'},
        {transform:'translate(0,0) scale(1)',transformOrigin:'0 0'}
      ],390,0,'cubic-bezier(.19,.84,.22,1.035)');
    }

    // Only choreograph visible siblings. Never transform main or the article:
    // both contain fixed progress indicators and sticky navigation.
    const targets = main.querySelectorAll(
      '.hero > div,section[data-nosnippet],.heading,.posts > a,.project,.page-intro,'+
      '.em-lost,.em-empty,.search-form,.tool-card,.tool-stage,.story-topics,.story-head h1,.story-head .meta,'+
      '.entry-content,.story-toc,.post-feedback,.post-navigation,.section-link'
    );
    const visible = [];
    for (const el of targets) {
      if (el === title && source) continue;
      const rect = el.getBoundingClientRect();
      if (rect.height && rect.bottom > 0 && rect.top < innerHeight) visible.push(el);
      if (visible.length >= 10) break;
    }
    const shift = direction * Math.min(88,innerWidth * .105);
    visible.forEach((el,i) => {
      const tile = el.matches('.posts > a,.tool-card,.art,.project,.page-intro,section[data-nosnippet]');
      const origin = direction > 0 ? 'left center' : 'right center';
      const headline = el.matches('.heading,.story-head h1,.page-intro');
      const enter = headline ? 'translateX('+(shift*1.35)+'px)' : tile
        ? 'perspective(1100px) translateX('+shift+'px) rotateY('+(direction*28)+'deg) scale(.965)'
        : 'translateX('+(shift*.58)+'px)';
      play(el,[
        {opacity:0,transform:enter,transformOrigin:origin},
        {opacity:1,offset:.72,transform:'translateX('+(-direction*3)+'px)'},
        {opacity:1,transform:'none',transformOrigin:origin}
      ],tile ? 385 : 300,Math.min(i*34,165)+(source ? 75 : 0));
    });
  }

  const panel = document.createElement('dialog');
  panel.className = 'em-panel';
  panel.innerHTML = '<div class="panel-title"><strong id="panel-label"></strong><button aria-label="关闭"><mdui-icon name="close"></mdui-icon></button></div><div class="panel-body"></div>';
  panel.setAttribute('aria-labelledby','panel-label');
  document.body.append(panel);
  function trigger(icon, label, name) {
    const btn = document.createElement('button');
    btn.className = name;
    btn.setAttribute('aria-label',label);
    btn.setAttribute('aria-haspopup','dialog');
    btn.innerHTML = '<mdui-icon name="' + icon + '"></mdui-icon>';
    return btn;
  }
  const menu = trigger('menu','打开导航','em-menu');
  bar.prepend(menu);
  const chapters = trigger('format_list_bulleted','文章目录','em-chapters');
  const caption = document.createElement('span');
  caption.textContent = '目录';
  chapters.append(caption);
  document.body.append(chapters);
  const desktop = matchMedia('(min-width:900px)');
  const root = document.documentElement;
  const toggle = bar.querySelector('.rail-toggle');
  const tile = bar.querySelector('.rail-tile');
  const tileSwitch = document.querySelector('#em-tiles');
  const pause = tile.querySelector('.tile-pause');
  const pages = tile.querySelector('.tile-pages');
  const tileBody = tile.querySelector('.tile-content');
  function store(key,value) {
    try { localStorage.setItem(key,value); return true; } catch { return false; }
  }
  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  // Remove only the obsolete reading log, leaving bookmarks intact.
  try { localStorage.removeItem('em-recent'); } catch {}
  const labels = ['已发布文章','写作天数','每日一言'];
  let page = 0, timer, quote = '';
  let paused = read('em-tile-pause') === '1';
  const archive = tile.dataset.archive;
  function renderTile(animate = false) {
    const text = document.querySelector('#card-quote-text');
    if (text?.textContent && !document.querySelector('#btn-copy-quote')?.disabled) quote = text.textContent;
    const daily = ['温故而知新。','千里之行，始于足下。','学而时习之，不亦说乎。','不积跬步，无以至千里。'];
    const values = [tile.dataset.count+' 篇',tile.dataset.days+' 天',
      tile.dataset.quote || quote || daily[Math.floor(Date.now()/86400000)%daily.length]];
    tileBody.querySelector('small').textContent = labels[page];
    tileBody.querySelector('b').textContent = values[page];
    tileBody.title = values[page];
    tile.dataset.page = page;
    if (page === 2) tileBody.removeAttribute('href');
    else tileBody.href = archive;
    for (const [i,dot] of [...pages.children].entries()) dot.setAttribute('aria-pressed',String(i===page));
    if (animate && intensity()==='full') play(tileBody,[
      {opacity:0,transform:'perspective(440px) translateY(14px) rotateX(-38deg)'},
      {opacity:1,transform:'none'}
    ],350);
  }
  function schedule() {
    clearInterval(timer);
    const enabled = intensity()==='full' && !paused;
    pause.hidden = intensity()!=='full';
    pause.setAttribute('aria-label',paused ? '继续轮换' : '暂停轮换');
    pause.querySelector('mdui-icon').name = paused ? 'play_arrow' : 'pause';
    if (!enabled || tile.hidden || document.hidden || (desktop.matches ? !root.classList.contains('rail-wide') : !panel.open || !panel.contains(tile)) ||
        (matchMedia('(hover:hover)').matches && tile.matches(':hover')) || tile.querySelector(':focus-visible')) return;
    timer = setInterval(nextTile,Number(window.emDefaults.seconds)*1000);
  }
  function nextTile() {
    page = (page+1)%labels.length;
    renderTile(true);
  }
  for (const [i,label] of labels.entries()) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label',label);
    dot.onclick = () => { page=i; renderTile(true); };
    pages.append(dot);
  }
  pause.onclick = () => {
    paused = !paused;
    store('em-tile-pause',paused ? '1':'0');
    schedule();
  };
  tileSwitch.checked = window.emDefaults.preview || !read('em-tiles') ? window.emDefaults.tiles : read('em-tiles') !== 'off';
  tile.hidden = !tileSwitch.checked;
  tileSwitch.addEventListener('change',() => {
    tile.hidden = !tileSwitch.checked;
    store('em-tiles',tile.hidden ? 'off':'on');
    schedule();
  });
  for (const type of ['pointerenter','pointerleave','focusin','focusout']) {
    tile.addEventListener(type,() => requestAnimationFrame(schedule));
  }
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('em-motion-change',schedule);
  reduced.addEventListener('change',schedule);
  function syncRail() {
    const wide = root.classList.contains('rail-wide');
    toggle.setAttribute('aria-expanded',String(wide));
    toggle.title = wide ? '收起侧栏' : '展开侧栏';
    toggle.setAttribute('aria-label',toggle.title);
    schedule();
  }
  let railAnimations=[];
  toggle.onclick = () => {
    const animate=intensity()==='full';
    const items=animate ? [...bar.querySelectorAll('.rail-toggle,.brand img,#em-find mdui-icon,nav mdui-icon,.rail-private mdui-icon,#palette')] : [];
    const before=items.map(el=>el.getBoundingClientRect());
    railAnimations.forEach(animation=>animation.cancel());
    const wide=root.classList.toggle('rail-wide');
    store('em-rail',wide ? 'wide':'compact');
    syncRail();
    // The children use their final widths while the rail clips the reveal.
    const after=items.map(el=>el.getBoundingClientRect());
    railAnimations=items.map((el,i)=>{
      const dx=before[i].left-after[i].left, dy=before[i].top-after[i].top;
      return play(el,[{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],310,0,'cubic-bezier(.2,0,0,1)');
    }).filter(Boolean);
    if (animate && wide) {
      bar.querySelectorAll('.rail-group,.rail-tile,.brand span').forEach((item,i)=>{
        const animation=play(item,[{opacity:0,translate:'-12px 0'},{opacity:1,translate:'0 0'}],220,40+i*25);
        if (animation) railAnimations.push(animation);
      });
    }
  };
  syncRail();
  desktop.addEventListener('change',() => {
    if (desktop.matches && !panel.classList.contains('sheet')) panel.close();
    syncRail();
  });

  function drawer() {
    const fragment = document.createDocumentFragment();
    for (const item of bar.querySelectorAll(':scope > .brand,:scope > .rail-group,:scope > nav,:scope > .rail-private')) {
      fragment.append(item.cloneNode(true));
      if (item.matches('.brand')) fragment.append(tile);
    }
    const social = document.createElement('div');
    social.className = 'drawer-social';
    for (const item of document.querySelectorAll('footer .footer-links [data-social]')) {
      social.append(item.cloneNode(true));
    }
    fragment.append(social);
    return fragment;
  }
  const topButton = trigger('arrow_upward','返回顶部','em-up');
  topButton.removeAttribute('aria-haspopup');
  topButton.onclick = () => window.scrollTo({top:0,behavior:intensity() === 'full' ? 'smooth' : 'instant'});
  document.body.append(topButton);
  const heading = document.createElement('strong');
  heading.className = 'em-caption';
  menu.after(heading);
  const options = document.createElement('dialog');
  options.className = 'em-panel em-options';
  options.setAttribute('aria-label','收藏夹');
  options.innerHTML = `
    <div class="panel-title">
      <button class="library-back" aria-label="返回导航"><mdui-icon name="arrow_back"></mdui-icon></button>
      <strong>收藏夹</strong><small aria-live="polite"></small>
      <button aria-label="关闭"><mdui-icon name="close"></mdui-icon></button>
    </div>
    <div class="library-current">
      <div><small>正在阅读</small><p></p></div>
      <button data-save aria-pressed="false"><mdui-icon name="bookmark_border"></mdui-icon></button>
    </div>
    <div class="library-list"></div>
    <div class="library-empty">
      <mdui-icon name="bookmark_border" aria-hidden="true"></mdui-icon>
      <strong>还没有收藏的文章</strong>
      <p>打开文章的收藏夹，点书签即可收藏。</p>
      <a>浏览全部文章 →</a>
    </div>
    <div class="library-foot">收藏仅保存在此浏览器中</div>`;
  document.body.append(options);
  const currentRow = options.querySelector('.library-current');
  const saveButton = options.querySelector('[data-save]');
  const list = options.querySelector('.library-list');
  const empty = options.querySelector('.library-empty');
  empty.querySelector('a').href = archive;
  const railLibrary = bar.querySelector('[data-library]');
  function alignLibrary() {
    if (!options.open || !desktop.matches) return;
    const rect = railLibrary.getBoundingClientRect();
    const top = Math.max(12, Math.min(innerHeight-options.offsetHeight-12,rect.top-12));
    options.style.setProperty('--library-top',top+'px');
  }
  new ResizeObserver(alignLibrary).observe(options);
  window.addEventListener('resize',alignLibrary);
  const articleUrl = () => document.querySelector('main .em-share')?.dataset.url || location.href.split('#')[0];
  function saved() {
    try {
      return Object.entries(JSON.parse(localStorage.getItem('em-saved') || '{}'))
        .filter(([url]) => url.startsWith(location.origin + '/'));
    } catch { return []; }
  }
  function library() {
    options.classList.toggle('from-menu',panel.open);
    renderSaved();
    options.showModal();
    railLibrary.setAttribute("aria-expanded","true");
    alignLibrary();
    options.scrollTop = 0;
  }
  function renderSaved() {
    const entries = saved().reverse();
    options.querySelector('.panel-title small').textContent = entries.length+' 篇';
    currentRow.hidden = !document.querySelector('main .em-share');
    currentRow.querySelector('p').textContent = heading.textContent;
    const active = entries.some(([url]) => url === articleUrl());
    saveButton.setAttribute('aria-pressed',String(active));
    saveButton.title = active ? '取消收藏当前文章' : '收藏当前文章';
    saveButton.setAttribute('aria-label',saveButton.title);
    saveButton.querySelector('mdui-icon').name = active ? 'bookmark' : 'bookmark_border';
    empty.hidden = entries.length > 0 || !currentRow.hidden;
    list.replaceChildren();
    for (const [url,title] of entries) {
      if (!currentRow.hidden && url === articleUrl()) continue;
      const link = document.createElement('a');
      link.href = url;
      link.innerHTML = '<mdui-icon name="article--outlined" aria-hidden="true"></mdui-icon><div></div>';
      link.lastElementChild.textContent = title;
      list.append(link);
    }
  }
  saveButton.onclick = () => {
    const items = Object.fromEntries(saved());
    const url = articleUrl();
    if (items[url]) delete items[url];
    else items[url] = heading.textContent;
    try { localStorage.setItem('em-saved',JSON.stringify(items)); renderSaved(); }
    catch { alert('浏览器无法保存收藏'); }
  };

  function onLibraryClick(e) {
    const target = e.target.closest('[data-library]');
    if (target) library();
  }
  bar.addEventListener('click',onLibraryClick);
  panel.addEventListener('click',onLibraryClick);
  options.onclick = e => {
    if (e.target.closest('.library-back')) return options.close();
    const rect = options.getBoundingClientRect();
    const outside = e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    if (e.target.closest('.panel-title button,a') || (e.target === options && outside)) {
      options.close();
      panel.close();
    }
  };
  desktop.addEventListener('change',() => {
    options.classList.remove('from-menu');
  });
  options.onclose = () => {
    railLibrary.setAttribute('aria-expanded','false');
    options.classList.remove('from-menu');
  };
  bar.addEventListener('focusin', () => bar.classList.remove('em-away'));
  let anchor = 0, home = false;
  function updateBar() {
    const y = Math.max(0,scrollY);
    topButton.hidden = !home || y < 320;
    if (y < 64 || Math.abs(y-anchor) > 14) {
      bar.classList.toggle('em-away',y > 90 && y > anchor);
      chapters.classList.toggle('em-small',y > 90 && y > anchor);
      anchor = y;
    }
  }
  window.addEventListener('scroll',updateBar,{passive:true});
  function openPanel(isMenu) {
    const source = isMenu ? drawer() : document.querySelector('.story-toc ol');
    if (!source) return;
    panel.classList.toggle('sheet', !isMenu);
    panel.querySelector('strong').textContent = isMenu ? '站点导航' : '文章目录';
    panel.querySelector('.panel-body').replaceChildren(isMenu ? source : source.cloneNode(true));
    panel.showModal();
    if (!isMenu) {
      anchorDialog(panel,chapters);
      window.positionChapter(panel.querySelector('ol'));
    }
    schedule();
    panel.scrollTop = 0;
    const selected = panel.querySelector('[aria-current]');
    if (!isMenu && selected) panel.scrollTop = Math.max(0, selected.getBoundingClientRect().top - panel.getBoundingClientRect().top - panel.clientHeight / 2);
  }
  menu.onclick = () => openPanel(true);
  chapters.onclick = () => openPanel(false);
  panel.addEventListener('close',() => {
    if (panel.open) return;
    bar.querySelector('.bar-settings').before(tile);
    schedule();
  });
  panel.onclick = e => {
    if (e.target.closest('.chapter-fold')) return;
    if (e.target.closest('[data-library],.rail-tile button,.tile-content:not([href])')) return;
    if (e.target === panel || e.target.closest('button,a')) panel.close();
  };
  function highlight(container,term) {
    const words=term.trim().split(/\s+/).filter(Boolean).map(word=>word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
    if (!words.length) return;
    const pattern=new RegExp('('+words.join('|')+')','gi');
    for (const node of [...container.childNodes]) {
      if (node.nodeType!==Node.TEXT_NODE) continue;
      const parts=node.data.split(pattern);
      if (parts.length===1) continue;
      node.replaceWith(...parts.map((text,i)=>{
        if (!(i%2)) return text;
        const mark=document.createElement('mark');
        mark.textContent=text;
        return mark;
      }));
    }
  }
  // Keep date navigation available without JS via the native disclosure.
  document.addEventListener('click',e=>{
    const picker=document.querySelector('.em-time-picker[open]');
    if (picker && (!picker.contains(e.target) || e.target.closest('a'))) picker.open=false;
  });
  document.addEventListener('keydown',e=>{
    if (e.key!=='Escape' || document.querySelector('dialog[open]')) return;
    const picker=document.querySelector('.em-time-picker[open]');
    if (picker) {
      picker.open=false;
      picker.querySelector('summary').focus({preventScroll:true});
    }
  });
  let scope;
  function mount(first) {
    scope?.abort();
    scope = new AbortController();
    if (!first) mountSiteContent();
    const term=new URL(location.href).searchParams.get('s');
    if (term) document.querySelectorAll('main .posts h3,main .destination-hits h3,main .card-excerpt').forEach(el=>highlight(el,term.slice(0,150)));
    if (window.mountReader) {
      mountReader(scope.signal);
      mountLikes(scope.signal);
    }
    const bookmarks = document.querySelector('.em-bookmarks');
    if (bookmarks) bookmarks.onclick = () => library();
    const share = document.querySelector('.em-share');
    if (share) {
      share.onclick = async () => {
        try {
          const module = await import(shareModule.href);
          if (share.isConnected) module.openShare(share,anchorDialog);
        } catch { SiteUI.showSnackbar('分享面板加载失败，请重试'); }
      };
    }
    home = !!document.querySelector('main .hero#about');
    heading.textContent = document.querySelector('main .story-head h1')?.textContent || '';
    renderTile();
    anchor = scrollY;
    bar.classList.remove('em-away');
    chapters.classList.remove('em-small');
    updateBar();
    chapters.hidden = !document.querySelector('.story-toc');
  }
  mount(true);
  document.documentElement.classList.add('em-ready');

  let pending, current = location.href;
  const base = url => url.split('#')[0];
  let step = history.state?.emStep ?? 0;
  const save = () => history.replaceState({...history.state,emStep:step,emY:scrollY},'');
  history.scrollRestoration = 'manual';
  save();
  let scrollTimer;
  window.addEventListener('scroll', () => {
    if (scrollTimer || pending) return;
    scrollTimer = setTimeout(() => {
      scrollTimer = null;
      if (location.href === current && !pending) save();
    }, 150);
  }, {passive:true});
  const metadata = 'link[rel="canonical"],meta[name="description"],meta[name="robots"],meta[property^="og:"],meta[name^="twitter:"],script[type="application/ld+json"]';
  const finder = document.querySelector('.em-find-dialog');
  const field = finder.querySelector('input[type=search]');
  const found = finder.querySelector('.em-found');
  const category=field.form.elements.cat;
  if (category) category.onchange=()=>field.dispatchEvent(new Event('input'));
  function searchURL(form,term) {
    const url=new URL(form.action);
    url.searchParams.set('s',term);
    const cat=form.elements.cat?.value;
    if (cat && cat!=='0') url.searchParams.set('cat',cat);
    return url;
  }
  finder.addEventListener('keydown',e=>{
    if (e.isComposing || !['ArrowDown','ArrowUp'].includes(e.key)) return;
    const rows=[field,...found.querySelectorAll('a')];
    const index=rows.indexOf(e.target);
    if (index<0 || rows.length<2) return;
    e.preventDefault();
    rows[(index+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length].focus();
  });
  let debounce, lookup, searchPage;
  function cancelSearch() {
    searchPage = null;
    clearTimeout(debounce);
    lookup?.abort();
    found.replaceChildren();
    found.removeAttribute('aria-busy');
  }
  const viewport = window.visualViewport;
  function fitSearch() {
    if (!viewport) return;
    finder.style.setProperty('--find-top', viewport.offsetTop + 'px');
    finder.style.setProperty('--find-height', viewport.height + 'px');
  }
  function showSearch() {
    if (document.querySelector('dialog[open],mdui-dialog[open]')) return;
    field.value = new URL(location.href).searchParams.get('s') || '';
    if (category) category.value=new URL(location.href).searchParams.get('cat') || '0';
    fitSearch();
    viewport?.addEventListener('resize', fitSearch);
    viewport?.addEventListener('scroll', fitSearch);
    finder.showModal();
    anchorDialog(finder,document.querySelector('#em-find'));
    // Establish the opening position before starting the reversible transition.
    finder.getBoundingClientRect();
    finder.classList.add('is-visible');
    field.focus();
    field.select();
    if (field.value) field.dispatchEvent(new Event('input'));
  }
  document.querySelector('#em-find').onclick = showSearch;
  document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]')) return;
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing ||
        e.composedPath().some(n => n.isContentEditable || n.matches?.('input,textarea,select'))) return;
    e.preventDefault();
    showSearch();
  });
  function closeSearch() {
    if (!finder.open || !finder.classList.contains('is-visible')) return;
    clearTimeout(debounce);
    lookup?.abort();
    finder.classList.remove('is-visible');
    const transitions = finder.getAnimations().filter(a => a.transitionProperty === 'opacity');
    Promise.allSettled(transitions.map(a => a.finished)).then(() => finder.close());
  }
  finder.oncancel = e => {
    e.preventDefault();
    closeSearch();
  };
  finder.onclose = () => {
    viewport?.removeEventListener('resize', fitSearch);
    viewport?.removeEventListener('scroll', fitSearch);
    cancelSearch();
  };
  finder.onclick = e => {
    if (e.target === finder || e.target.closest('.panel-title button,a')) closeSearch();
  };
  field.oninput = e => {
    cancelSearch();
    const term = field.value.trim();
    if (!term || e.isComposing) return;
    debounce = setTimeout(async () => {
      const controller = lookup = new AbortController();
      found.setAttribute('aria-busy','true');
      found.textContent = '搜索中…';
      const url = searchURL(field.form,term);
      try {
        const response = await fetch(url, {signal:controller.signal});
        if (!response.ok) throw Error();
        const html = await response.text();
        if (controller.signal.aborted) return;
        const doc = new DOMParser().parseFromString(html,'text/html');
        if (anonymous && !response.redirected && !/no-store|private|no-cache|max-age=0/i.test(response.headers.get('cache-control') || '')) {
          searchPage = {html,url:url.href,expires:Date.now()+10000};
        }
        const hits = [...doc.querySelectorAll('main .destination-hits > a,main .posts > a')];
        found.replaceChildren();
        if (!hits.length) {
          found.innerHTML = '<div class="em-empty"><h2>没有匹配的内容</h2><p>试试更短的关键词，或检查拼写。</p></div>';
        }
        for (const hit of hits.slice(0,5)) {
          const a = document.createElement('a');
          a.href = hit.href;
          const info = document.createElement('div');
          info.textContent = hit.querySelector('h3').textContent;
          highlight(info,term);
          const excerpt=hit.querySelector('.card-excerpt');
          if (excerpt) {
            const snippet=document.createElement('small');
            snippet.textContent=excerpt.textContent;
            highlight(snippet,term);
            if (snippet.querySelector('mark')) info.append(snippet);
          }
          const meta = hit.querySelector('small');
          if (meta) info.append(meta.cloneNode(true));
          a.append(info);
          found.append(a);
          if (intensity()==='full') play(a,[{opacity:0,transform:'translateX(26px)'},{opacity:1,transform:'none'}],245,found.children.length*24);
        }
      } catch {
        if (!controller.signal.aborted) found.textContent = '预览暂不可用，按回车查看搜索结果。';
      } finally {
        if (lookup===controller) found.removeAttribute('aria-busy');
      }
    }, 320);
  };
  let cancelChapter;
  function scrollChapter(target) {
    cancelChapter?.();
    for (let parent=target.parentElement;parent;parent=parent.parentElement) {
      if (parent.matches('details')) parent.open=true;
      if (parent.matches('.em-pane')) parent.dispatchEvent(new Event('em-reveal'));
    }
    const start=scrollY;
    const root=document.documentElement;
    const offset=Math.max(84,parseFloat(getComputedStyle(root).scrollPaddingTop)||0);
    const goal=Math.max(0,Math.min(root.scrollHeight-innerHeight,start+target.getBoundingClientRect().top-offset));
    const distance=goal-start;
    const duration=intensity()==='full' ? Math.min(580,230+Math.sqrt(Math.abs(distance))*6) : 0;
    const session=new AbortController();
    let frame;
    function cleanup() {
      cancelAnimationFrame(frame);
      session.abort();
      target.removeAttribute('data-arriving');
      cancelChapter=null;
    }
    cancelChapter=cleanup;
    const interrupt=()=>{
      cleanup();
      target.dispatchEvent(new Event('em-chapter',{bubbles:true}));
    };
    for (const type of ['wheel','touchstart','pointerdown','keydown','resize','em-motion-change']) {
      window.addEventListener(type,interrupt,{passive:true,signal:session.signal});
    }
    reduced.addEventListener('change',interrupt,{signal:session.signal});
    target.setAttribute('data-arriving','');
    target.dispatchEvent(new Event('em-chapter',{bubbles:true}));
    const then=performance.now();
    function tick(now) {
      const t=duration ? Math.min(1,Math.max(0,(now-then)/duration)) : 1;
      const eased=t*t*(3-2*t);
      window.scrollTo({top:start+distance*eased,behavior:'instant'});
      if (t<1) frame=requestAnimationFrame(tick);
      else {
        if (duration) play(target,[
          {backgroundColor:'rgb(var(--mdui-color-secondary-container))'},
          {backgroundColor:'transparent'}
        ],740);
        // Keep the chosen item selected at the end of short sections.
        window.addEventListener('scrollend',cleanup,{once:true,signal:session.signal});
        session.signal.addEventListener('abort',()=>clearTimeout(timer));
        const timer=setTimeout(cleanup,180);
      }
    }
    tick(then);
  }
  function position(url,y,chapter=false) {
    cancelChapter?.();
    const id = new URL(url).hash.slice(1);
    let target;
    try { target = document.getElementById(decodeURIComponent(id)); } catch {}
    if (chapter && target) return scrollChapter(target);
    if (y == null && target) target.scrollIntoView();
    else scrollTo(0,y || 0);
  }
  function stopLoading() {
    document.querySelector('.em-pending-card')?.classList.remove('em-pending-card');
    window.emLoader.hide();
    document.querySelector('main').removeAttribute('aria-busy');
  }
  // Cache only marked anonymous public article responses, never parsed DOM or form state.
  const pagesByUrl = new Map();
  const inflight = new Map();
  const anonymous = !document.body.classList.contains('logged-in') && !window.emDefaults.preview;
  function readPage(url,signal,warm=false) {
    const key = base(url);
    if (!warm && searchPage?.url===key && searchPage.expires>Date.now()) return Promise.resolve(searchPage);
    const saved = pagesByUrl.get(key);
    if (saved && saved.expires>Date.now()) return Promise.resolve(saved);
    pagesByUrl.delete(key);
    if (inflight.has(key)) return inflight.get(key);
    const task = fetch(key,{signal,headers:{Accept:'text/html'},priority:warm?'low':'auto'}).then(async response=>{
      if ((!response.ok && response.status!==404) || !response.headers.get('content-type')?.includes('text/html') ||
          new URL(response.url).origin!==location.origin) throw Error();
      const html = await response.text();
      const result = {html,redirected:response.redirected,url:response.url};
      const policy = response.headers.get('cache-control') || '';
      const maxAge = Number(policy.match(/max-age=(\d+)/i)?.[1] ?? 30);
      if (anonymous && response.ok && !response.redirected && html.length<500000 &&
          /<main [^>]*data-public-article[ >]/.test(html) && !/no-store|no-cache|private/i.test(policy) && maxAge>0) {
        if (pagesByUrl.size>=4) pagesByUrl.delete(pagesByUrl.keys().next().value);
        result.expires = Date.now()+Math.min(30,maxAge)*1000;
        pagesByUrl.set(key,result);
      }
      return result;
    });
    if (warm) {
      inflight.set(key,task);
      task.catch(()=>{}).finally(()=>inflight.delete(key));
    }
    return task;
  }
  if (anonymous) {
    let hover;
    function anticipate(event) {
      const link = event.target.closest?.('.posts > a[data-warm]');
      const connection = navigator.connection;
      if (!link || link.origin!==location.origin || connection?.saveData || /2g/.test(connection?.effectiveType)) return;
      clearTimeout(hover);
      hover = setTimeout(()=>{
        if (pending || document.hidden || inflight.size || !link.isConnected ||
            !(link.matches(':hover,:focus-visible') || event.type==='pointerdown')) return;
        const controller = new AbortController();
        const timeout = setTimeout(()=>controller.abort(),6000);
        loadReader().catch(()=>{});
        readPage(link.href,controller.signal,true).catch(()=>{}).finally(()=>clearTimeout(timeout));
      },event.type==='pointerdown'?0:140);
    }
    document.addEventListener('pointerover',e=>{ if(e.pointerType==='mouse') anticipate(e); });
    document.addEventListener('focusin',anticipate);
    document.addEventListener('pointerdown',e=>{ if (e.button===0 && e.pointerType!=='touch') anticipate(e); });
    window.addEventListener('pagehide',()=>pagesByUrl.clear());
  }
  async function visit(url, back = false, y, card = null, direction = 1) {
    cancelChapter?.();
    pending?.abort();
    cancelMotion();
    document.querySelector('.em-pending-card')?.classList.remove('em-pending-card');
    const request = pending = new AbortController();
    const skeleton = card ? setTimeout(() => {
      if (pending !== request) return;
      card.classList.add('em-pending-card');
      const bounds = card.getBoundingClientRect();
      if (bounds.top >= 0 && bounds.bottom <= innerHeight) window.emLoader.hide();
    },450) : undefined;
    panel.close();
    const timeout = setTimeout(() => request.abort(),12000);
    document.querySelector('main').setAttribute('aria-busy','true');
    window.emLoader.start();
    try {
      const response = await readPage(url,request.signal);
      if (request.signal.aborted) throw Error();
      const doc = new DOMParser().parseFromString(response.html,'text/html');
      const next = doc.querySelector('body > main');
      const nextNav = doc.querySelector('.site-bar nav');
      if (!next || !nextNav || next.querySelector('script') || !doc.querySelector('#em-navigation-js')) throw Error();
      if (next.querySelector('.entry-content,.post-like')) await loadReader();
      if (pending !== request) return;
      if (response.redirected) url = response.url + new URL(url).hash;
      if (!back) {
        save();
        history.pushState({emStep:++step,emY:0},'',url);
      } else if (url !== location.href) history.replaceState(history.state,'',url);
      const source = titleSource(card);
      current = location.href;
      document.documentElement.classList.remove('tile-intro','rail-intro');
      document.title = doc.title;
      document.documentElement.lang = doc.documentElement.lang;
      document.body.className = doc.body.className;
      document.head.querySelectorAll(metadata).forEach(n => n.remove());
      document.head.append(...doc.head.querySelectorAll(metadata));
      for (const el of doc.head.querySelectorAll('style[id^="wp-block-"],link[id^="wp-block-"]')) {
        if (!document.getElementById(el.id)) document.head.append(el);
      }
      const active = nextNav.querySelector('[aria-current]')?.dataset.section;
      const previous = nav.querySelector('[aria-current]');
      const from = previous?.querySelector('span').getBoundingClientRect().top;
      for (const a of nav.querySelectorAll('a')) {
        a.classList.remove('em-gliding');
        const icon = a.querySelector('[data-icon]');
        icon.name = icon.dataset.icon + (a.dataset.section === active ? '' : '--outlined');
        if (a.dataset.section === active) a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      }
      const selected = nav.querySelector('[aria-current]');
      if (selected && previous && selected !== previous && intensity() === 'full') {
        if (!back && !card) {
          direction = previous.compareDocumentPosition(selected) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1;
        }
        const offset = from - selected.querySelector('span').getBoundingClientRect().top;
        if (offset) {
          selected.style.setProperty('--rail-offset',offset+'px');
          selected.classList.add('em-gliding');
          play(selected.querySelector('mdui-icon'),[{scale:'.76'},{scale:'1'}],285,60,'cubic-bezier(.2,1.6,.35,1)');
        }
      }
      document.querySelector('body > main').replaceWith(next);
      mount(false);
      next.tabIndex = -1;
      next.focus({preventScroll:true});
      // Wait for MDUI to lay out the new list before measuring visible tiles.
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (pending !== request) return;
      position(url,y);
      if (!new URL(url).hash) arrive(next,direction,source);
    } catch {
      if (pending === request) location.assign(url);
    } finally {
      clearTimeout(skeleton);
      clearTimeout(timeout);

      if (pending === request) {
        stopLoading();
        pending = null;
      }
    }
  }
  document.addEventListener('click', e => {
    if (window.emDefaults.preview || e.defaultPrevented || e.button || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    const link = e.composedPath().find(n=>n.matches?.('mdui-button[href],a[href]'));
    if (!link || link.hasAttribute('download') || link.closest('#wpadminbar,[contenteditable]') ||
        (link.getAttribute('target') && link.getAttribute('target') !== '_self')) return;
    const url = new URL(link.getAttribute('href'),location.href);
    if (url.origin !== location.origin || /\/wp-(admin|content|includes|login|json)|\.[a-z0-9]+$/i.test(url.pathname) ||
        url.searchParams.has('preview') || url.searchParams.has('action')) return;
    e.preventDefault();
    if (base(url.href) === base(location.href)) {
      pending?.abort();
      pending = null;
      stopLoading();
      save();
      if (url.href !== current) history.pushState({emStep:++step},'',url);
      current = location.href;
      position(current,undefined,link.hasAttribute('data-chapter'));
      return;
    }
    const card = link.matches('.posts > a') ? link : null;
    const returning = link.matches('.reading .section-link,.nav-previous a');
    visit(url.href,false,undefined,card,returning ? -1 : 1);
  });
  document.addEventListener('submit', e => {
    if (window.emDefaults.preview || e.defaultPrevented || !e.target.matches('form.search-form') || e.target.method !== 'get') return;
    const url = new URL(e.target.action);
    if (url.origin !== location.origin) return;
    e.preventDefault();
    const term = e.target.elements.s.value.trim();
    if (!term) return e.target.elements.s.focus();
    closeSearch();
    visit(searchURL(e.target,term).href);
  });
  addEventListener('popstate', e => {
    closeSearch();
    document.querySelectorAll('#colors[open],.em-panel[open]').forEach(dialog => dialog.close());
    const nextStep = e.state?.emStep ?? 0;
    const direction = nextStep > step ? 1 : -1;
    step = nextStep;
    if (base(current) !== base(location.href)) visit(location.href,true,e.state?.emY,null,direction);
    else {
      pending?.abort();
      pending = null;
      stopLoading();
      current = location.href;
      position(current,e.state?.emY);
    }
  });
})();
