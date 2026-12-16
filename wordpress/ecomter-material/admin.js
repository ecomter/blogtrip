(() => {
  const widget = document.querySelector('#em_writing .inside');
  const form = document.querySelector('#posts-filter');
  if (!widget && !form) return;
  const loader = document.createElement('div');
  loader.className = 'em-admin-loader';
  try {
    if (localStorage.getItem('em-loader') === 'line') loader.classList.add('em-admin-line');
  } catch {}
  loader.hidden = true;
  loader.setAttribute('role', 'status');
  const logo = new Image(36, 36);
  logo.src = emAdmin.logo;
  logo.alt = '正在加载';
  loader.append(logo);
  document.body.append(loader);
  const region = widget || form;
  const status = document.createElement('span');
  status.className = 'screen-reader-text';
  status.setAttribute('role', 'status');
  region.before(status);
  let pending;
  async function update(run, fallback) {
    pending?.abort();
    const request = pending = new AbortController();
    region.setAttribute('aria-busy', 'true');
    const delay = setTimeout(() => { loader.hidden = false; }, 100);
    const timeout = setTimeout(() => request.abort(), 12000);
    try {
      await run(request.signal);
    } catch {
      if (pending === request) fallback();
    } finally {
      clearTimeout(delay);
      clearTimeout(timeout);
      if (pending === request) {
        loader.hidden = true;
        region.removeAttribute('aria-busy');
        pending = null;
      }
    }
  }

  if (widget) {
    const enable = () => { widget.querySelector('#em-refresh').hidden = false; };
    enable();
    widget.addEventListener('click', event => {
      if (event.target.id !== 'em-refresh') return;
      update(async signal => {
        const response = await fetch(window.ajaxurl, {
          method: 'POST', signal,
          body: new URLSearchParams({action: 'em_drafts', _ajax_nonce: emAdmin.nonce})
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw Error();
        if (signal.aborted) return;
        widget.innerHTML = result.data;
        enable();
        widget.querySelector('#em-refresh').focus({preventScroll: true});
        status.textContent = '草稿已更新';
      }, () => { widget.querySelector('#em-refresh').textContent = '刷新失败，重试'; });
    });
    return;
  }

  // Keep the original form, bulk controls and tbody with WordPress event handlers.
  const keys = ['s','m','cat','author','post_type','post_status','show_sticky','order','orderby','mode'];
  const readOnly = url => url.origin === location.origin && url.pathname === location.pathname &&
    [...url.searchParams.keys()].every(key => keys.includes(key) || key === 'paged');
  if (!document.querySelector('#inline-edit') || !readOnly(new URL(location.href))) return;
  const safe = () => !form.querySelector('.inline-editor, input[name="post[]"]:checked, select[name^="action"] option:checked:not([value="-1"])');
  function browse(url, back = false) {
    update(async signal => {
      const response = await fetch(url, {signal, redirect: 'error'});
      if (!response.ok) throw Error();
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (signal.aborted) return;
      const incoming = doc.querySelector('#posts-filter');
      if (!incoming || !incoming.querySelector('#the-list') || incoming.querySelector('script') ||
          incoming.elements.post_type.value !== 'post') throw Error();
      if (!safe()) return;
      const parts = ['#the-list', '.top .tablenav-pages', '.bottom .tablenav-pages', '.search-box'];
      for (const selector of parts) {
        const old = form.querySelector(selector);
        const fresh = incoming.querySelector(selector);
        if (old && fresh) {
          old.className = fresh.className;
          old.replaceChildren(...fresh.childNodes);
        } else if (old || fresh) throw Error();
      }
      for (const key of ['m', 'cat', '_wp_http_referer', '_wpnonce']) {
        if (form.elements[key] && incoming.elements[key]) form.elements[key].value = incoming.elements[key].value;
      }
      const sortLinks = 'thead th.sortable a, thead th.sorted a, tfoot th.sortable a, tfoot th.sorted a';
      const targets = incoming.querySelectorAll(sortLinks);
      form.querySelectorAll(sortLinks).forEach((link, index) => {
        if (targets[index]) link.href = targets[index].href;
      });
      const divider = document.querySelector('.wrap > .wp-header-end');
      document.querySelector('.wrap > .subtitle')?.remove();
      const subtitle = doc.querySelector('.wrap > .subtitle');
      if (subtitle) divider.before(subtitle);
      if (!back) history.pushState({emList: true}, '', url);
      document.title = doc.title;
      status.textContent = form.querySelector('.displaying-num, .no-items')?.textContent || '列表已更新';
      if (!back) form.scrollIntoView({block: 'start'});
    }, () => location.assign(url));
  }
  form.addEventListener('click', event => {
    const link = event.target.closest('.tablenav-pages a');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || !safe()) return;
    const url = new URL(link.href);
    if (!readOnly(url)) return;
    event.preventDefault();
    browse(url);
  });
  form.addEventListener('submit', event => {
    if (event.defaultPrevented || !safe() || !['search-submit', 'post-query-submit'].includes(event.submitter?.id)) return;
    const url = new URL(location.pathname, location.origin);
    for (const [key, value] of new FormData(form)) {
      if (keys.includes(key) && value) url.searchParams.set(key, value);
      else if (!keys.includes(key) && !['action','action2','paged','_wpnonce','_wp_http_referer','filter_action'].includes(key)) return;
    }
    event.preventDefault();
    browse(url);
  });
  window.addEventListener('popstate', () => {
    if (safe()) browse(new URL(location.href), true);
  });
})();
