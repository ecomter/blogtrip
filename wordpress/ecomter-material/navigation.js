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
  // Keep drawer icons independent of the icon font and desktop rail styles.
  const paths = {
    center:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
    articles:'M5 3h14v18H5Z M9 8h6M9 12h6M9 16h3',
    tools:'M14 7l4-4a6 6 0 0 0-8 7L3 17a2.83 2.83 0 0 0 4 4l7-7a6 6 0 0 0 7-8l-4 4Z',
    friends:'M10 7H7a5 5 0 0 0 0 10h3M14 7h3a5 5 0 0 1 0 10h-3M8 12h8',
    about:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z'
  };
  function drawer() {
    const copy = nav.cloneNode(true);
    for (const link of copy.querySelectorAll('a')) {
      const path = paths[link.dataset.section];
      if (path) link.querySelector('span').innerHTML =
        '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
    }
    return copy;
  }

  const topButton = trigger('arrow_upward','返回顶部','em-up');
  topButton.removeAttribute('aria-haspopup');
  topButton.onclick = () => window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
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
  const articleUrl = () => location.href.split('#')[0];
  function saved() {
    try {
      return Object.entries(JSON.parse(localStorage.getItem('em-saved') || '{}'))
        .filter(([url]) => url.startsWith(location.origin + '/'));
    } catch { return []; }
  }
  function renderSaved() {
    const entries = saved();
    const active = entries.some(([url]) => url === articleUrl());
    saveButton.setAttribute('aria-pressed',String(active));
    saveButton.querySelector('span').textContent = active ? '取消收藏' : '收藏';
    saveButton.querySelector('mdui-icon').name = active ? 'bookmark' : 'bookmark_border';
    list.textContent = entries.length ? '' : '还没有收藏的文章';
    for (const [url,title] of entries.reverse()) {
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
    panel.scrollTop = 0;
    const selected = panel.querySelector('[aria-current]');
    if (selected) panel.scrollTop = Math.max(0, selected.offsetTop - panel.clientHeight / 2);
  }
  menu.onclick = () => openPanel(true);
  chapters.onclick = () => openPanel(false);
  panel.onclick = e => {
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
    if (bookmarks) bookmarks.onclick = () => { renderSaved(); options.showModal(); };
    const share = document.querySelector('.em-share');
    if (share) {
      share.onclick = async () => {
        try {
          const module = await import(shareModule.href);
          if (share.isConnected) module.openShare(share);
        } catch { SiteUI.showSnackbar('分享面板加载失败，请重试'); }
      };
    }
    home = !!nav.querySelector('[data-section="center"][aria-current]');
    heading.textContent = document.querySelector('main .story-head h1')?.textContent || '';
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
  const save = () => history.replaceState({...history.state,emY:scrollY},'');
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
    window.emLoader.hide();
    document.querySelector('main').removeAttribute('aria-busy');
  }
  async function visit(url, back = false, y, card = false) {
    pending?.abort();
    const request = pending = new AbortController();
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
        history.pushState({emY:0},'',url);
      } else if (url !== location.href) history.replaceState(history.state,'',url);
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
      for (const a of nav.querySelectorAll('a')) {
        if (a.dataset.section === active) a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      }
      document.querySelector('body > main').replaceWith(next);
      mount(false);
      next.tabIndex = -1;
      next.focus({preventScroll:true});
      if (back || new URL(url).hash) {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (pending !== request) return;
      }
      position(url,y);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !back) {
        next.animate([{opacity:.35,transform:card?'translateY(15px) scale(.985)':'translateX(14px)'},{opacity:1,transform:'none'}],
          {duration:260,easing:'cubic-bezier(.2,0,0,1)'});
      }
    } catch {
      if (pending === request) location.assign(url);
    } finally {
      clearTimeout(timeout);

      if (pending === request) {
        stopLoading();
        pending = null;
      }
    }
  }
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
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
      if (url.href !== current) history.pushState({},'',url);
      current = location.href;
      position(current);
      return;
    }
    visit(url.href,false,undefined,!!link.closest('.posts'));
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
    if (base(current) !== base(location.href)) visit(location.href,true,e.state?.emY);
    else {
      pending?.abort();
      pending = null;
      stopLoading();
      current = location.href;
      position(current,e.state?.emY);
    }
  });
})();
