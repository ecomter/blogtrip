const navigationScript = new URL(document.currentScript.src);
const themeBase = new URL('.', navigationScript);
const shareModule = new URL('share.js',themeBase);
shareModule.search = navigationScript.search;
let syntax;
function loadSyntax() {
  const load = file => new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = new URL(file, themeBase);
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  return syntax ||= load('highlight.min.js').then(() => load('powershell.min.js')).catch(err => {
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
  }

  // Capture the card before replacing main. Animate the real heading so selection
  // and accessibility never depend on a temporary copy of the text.
  function titleSource(link) {
    const title = link?.querySelector('h3');
    if (!title || intensity() !== 'full') return;
    const rect = title.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < innerHeight) {
      return {rect,size:parseFloat(getComputedStyle(title).fontSize)};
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
      '.search-form,.tool-card,.tool-stage,.story-topics,.story-head h1,.story-head .meta,'+
      '.entry-content,.story-toc,.post-feedback,.post-navigation,.section-link'
    );
    const visible = [];
    for (const el of targets) {
      if (el === title && source) continue;
      const rect = el.getBoundingClientRect();
      if (rect.height && rect.bottom > 0 && rect.top < innerHeight) visible.push(el);
      if (visible.length >= 10) break;
    }
    const shift = direction * Math.min(72,innerWidth * .09);
    visible.forEach((el,i) => {
      const tile = el.matches('.posts > a,.tool-card,.art,.project,.page-intro,section[data-nosnippet]');
      const origin = direction > 0 ? 'left center' : 'right center';
      const enter = tile
        ? 'perspective(1100px) translateX('+shift+'px) rotateY('+(direction*28)+'deg) scale(.965)'
        : 'translateX('+(shift*.58)+'px)';
      play(el,[
        {opacity:0,transform:enter,transformOrigin:origin},
        {opacity:1,offset:.65},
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
  function recent() {
    try {
      const data = JSON.parse(read('em-recent') || '[]');
      return data.filter(row => Array.isArray(row) && typeof row[0] === 'string' &&
        row[0].startsWith(location.origin+'/') && typeof row[1] === 'string');
    } catch { return []; }
  }
  function recordReading() {
    const share = document.querySelector('main .em-share');
    if (!share || document.querySelector('main .post-password-form')) return;
    const url = share.dataset.url;
    const entries = recent().filter(row => row[0] !== url);
    entries.unshift([url,heading.textContent]);
    store('em-recent',JSON.stringify(entries.slice(0,30)));
  }

  const labels = ['最近阅读','已发布文章','写作天数','每日一言'];
  let page = 0, timer, quote = '';
  let paused = read('em-tile-pause') === '1';
  const archive = tile.dataset.archive;
  function renderTile(animate = false) {
    const latest = recent()[0];
    const text = document.querySelector('#card-quote-text');
    if (text?.textContent && !document.querySelector('#btn-copy-quote')?.disabled) quote = text.textContent;
    const daily = ['温故而知新。','千里之行，始于足下。','学而时习之，不亦说乎。','不积跬步，无以至千里。'];
    const values = [latest?.[1] || '去读一篇文章',tile.dataset.count+' 篇',tile.dataset.days+' 天',
      tile.dataset.quote || quote || daily[Math.floor(Date.now()/86400000)%daily.length]];
    tileBody.querySelector('small').textContent = labels[page];
    tileBody.querySelector('b').textContent = values[page];
    tileBody.title = values[page];
    tile.dataset.page = page;
    if (page === 3) tileBody.removeAttribute('href');
    else tileBody.href = page === 0 && latest ? latest[0] : archive;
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
    if (!enabled || tile.hidden || document.hidden || (!desktop.matches && !(panel.open && panel.contains(tile))) ||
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
  tile.querySelector('.tile-next').onclick = nextTile;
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
    toggle.querySelector('mdui-icon').name = wide ? 'menu_open' : 'menu';
    schedule();
  }
  toggle.onclick = () => {
    const wide = root.classList.toggle('rail-wide');
    store('em-rail',wide ? 'wide':'compact');
    syncRail();
    if (wide && intensity()==='full') {
      bar.querySelectorAll('nav a,.rail-private button,.rail-tile').forEach((item,i) =>
        play(item,[{opacity:0,transform:'translateX(-24px)'},{opacity:1,transform:'none'}],300,35*i));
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
  options.className = 'em-panel sheet em-options';
  options.setAttribute('aria-label','收藏夹');
  options.innerHTML = `
    <div class="panel-title"><strong>收藏夹</strong><button aria-label="关闭"><mdui-icon name="close"></mdui-icon></button></div>
    <div class="em-tools">
      <button data-save><mdui-icon name="bookmark_border"></mdui-icon><span>收藏</span></button>
    </div>
    <details><summary>本机收藏</summary><div></div></details>`;
  document.body.append(options);

  const saveButton = options.querySelector('[data-save]');
  const list = options.querySelector('details div');
  const articleUrl = () => document.querySelector('main .em-share')?.dataset.url || location.href.split('#')[0];
  function saved() {
    try {
      return Object.entries(JSON.parse(localStorage.getItem('em-saved') || '{}'))
        .filter(([url]) => url.startsWith(location.origin + '/'));
    } catch { return []; }
  }
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.textContent = '清空阅读历史';
  options.querySelector('.em-tools').append(clear);
  clear.onclick = () => {
    if (!confirm('清空此浏览器中的阅读历史？')) return;
    if (!store('em-recent','[]')) return alert('浏览器无法清空历史');
    renderSaved(true);
    renderTile();
  };
  function library(historyMode = false) {
    panel.close();
    renderSaved(historyMode);
    options.showModal();
  }
  function renderSaved(historyMode = false) {
    const entries = historyMode ? recent() : saved().reverse();
    const title = historyMode ? '阅读历史' : '收藏夹';
    options.querySelector('strong').textContent = title;
    options.setAttribute('aria-label',title);
    options.querySelector('summary').textContent = historyMode ? '本机最近阅读' : '本机收藏';
    options.querySelector('details').open = true;
    clear.hidden = !historyMode || !entries.length;
    saveButton.hidden = historyMode || !document.querySelector('main .em-share');
    const active = entries.some(([url]) => url === articleUrl());
    saveButton.setAttribute('aria-pressed',String(active));
    saveButton.querySelector('span').textContent = active ? '取消收藏' : '收藏';
    saveButton.querySelector('mdui-icon').name = active ? 'bookmark' : 'bookmark_border';
    list.textContent = entries.length ? '' : historyMode ? '还没有阅读记录' : '还没有收藏的文章';
    for (const [url,title] of entries) {
      const link = document.createElement('a');
      link.href = url;
      link.textContent = title;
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
    if (target) library(target.dataset.library === 'recent');
  }
  bar.addEventListener('click',onLibraryClick);
  panel.addEventListener('click',onLibraryClick);
  options.onclick = e => {
    if (e.target === options || e.target.closest('.panel-title button,a')) options.close();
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
    schedule();
    panel.scrollTop = 0;
    const selected = panel.querySelector('[aria-current]');
    if (!isMenu && selected) panel.scrollTop = Math.max(0, selected.offsetTop - panel.clientHeight / 2);
  }
  menu.onclick = () => openPanel(true);
  chapters.onclick = () => openPanel(false);
  panel.addEventListener('close',() => {
    if (panel.open) return;
    bar.querySelector('.bar-settings').before(tile);
    schedule();
  });
  panel.onclick = e => {
    if (e.target.closest('.rail-tile button,.tile-content:not([href])')) return;
    if (e.target === panel || e.target.closest('button,a')) panel.close();
  };
  let scope;
  function mount(first) {
    scope?.abort();
    scope = new AbortController();
    if (!first) mountSiteContent();
    mountReader(scope.signal);
    mountLikes(scope.signal);
    const bookmarks = document.querySelector('.em-bookmarks');
    if (bookmarks) bookmarks.onclick = () => library();
    const share = document.querySelector('.em-share');
    if (share) {
      share.onclick = async () => {
        try {
          const module = await import(shareModule.href);
          if (share.isConnected) module.openShare(share);
        } catch { SiteUI.showSnackbar('分享面板加载失败，请重试'); }
      };
    }
    home = !!document.querySelector('main .hero#about');
    heading.textContent = document.querySelector('main .story-head h1')?.textContent || '';
    recordReading();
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
  let debounce, lookup;
  function cancelSearch() {
    clearTimeout(debounce);
    lookup?.abort();
    found.replaceChildren();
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
    fitSearch();
    viewport?.addEventListener('resize', fitSearch);
    viewport?.addEventListener('scroll', fitSearch);
    finder.showModal();
    // Establish the opening position before starting the reversible transition.
    finder.getBoundingClientRect();
    finder.classList.add('is-visible');
    field.focus();
    field.select();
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
      found.textContent = '搜索中…';
      const url = new URL(field.form.action);
      url.searchParams.set('s', term);
      try {
        const response = await fetch(url, {signal:controller.signal});
        if (!response.ok) throw Error();
        const doc = new DOMParser().parseFromString(await response.text(),'text/html');
        if (controller.signal.aborted) return;
        const hits = [...doc.querySelectorAll('main .posts > a')];
        found.textContent = hits.length ? '' : '没有找到文章，试试其他关键词。';
        for (const hit of hits.slice(0,5)) {
          const a = document.createElement('a');
          a.href = hit.href;
          a.textContent = hit.querySelector('h3').textContent;
          found.append(a);
        }
      } catch {
        if (!controller.signal.aborted) found.textContent = '预览暂不可用，按回车查看搜索结果。';
      }
    }, 320);
  };
  function position(url,y) {
    const id = new URL(url).hash.slice(1);
    let target;
    try { target = document.getElementById(decodeURIComponent(id)); } catch {}
    if (y == null && target) target.scrollIntoView();
    else scrollTo(0,y || 0);
  }
  function stopLoading() {
    document.querySelector('.em-pending-card')?.classList.remove('em-pending-card');
    window.emLoader.hide();
    document.querySelector('main').removeAttribute('aria-busy');
  }
  async function visit(url, back = false, y, card = null, direction = 1) {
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
      const response = await fetch(url,{signal:request.signal,headers:{Accept:'text/html'}});
      if (!response.ok || !response.headers.get('content-type')?.includes('text/html') ||
          new URL(response.url).origin !== location.origin) throw Error();
      const doc = new DOMParser().parseFromString(await response.text(),'text/html');
      const next = doc.querySelector('body > main');
      const nextNav = doc.querySelector('.site-bar nav');
      if (!next || !nextNav || next.querySelector('script') || !doc.querySelector('#em-navigation-js')) throw Error();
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
      position(current);
      return;
    }
    const card = link.matches('.posts > a') ? link : null;
    const returning = link.matches('.reading .section-link,.nav-previous a');
    visit(url.href,false,undefined,card,returning ? -1 : 1);
  });
  document.addEventListener('submit', e => {
    if (e.defaultPrevented || !e.target.matches('form.search-form') || e.target.method !== 'get') return;
    const url = new URL(e.target.action);
    if (url.origin !== location.origin) return;
    e.preventDefault();
    const term = e.target.elements.s.value.trim();
    if (!term) return e.target.elements.s.focus();
    closeSearch();
    url.searchParams.set('s',term);
    visit(url.href);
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
