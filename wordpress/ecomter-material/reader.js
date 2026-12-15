(() => {
  const content = document.querySelector('.entry-content');
  const bar = document.querySelector('.read-progress');
  if (!content || !bar || content.querySelector('.post-password-form')) return;
  const units = content.textContent.match(/[\p{Script=Han}]|[\p{L}\d]+?(?=[\p{Script=Han}]|[^\p{L}\d]|$)/gu)?.length || 0;
  const time = document.querySelector('.read-time');
  if (units) {
    time.append('约 ' + Math.ceil(units / 350) + ' 分钟');
    time.hidden = false;
  }
  if (window.hljs) highlightBlocks(content);
  for (const code of content.querySelectorAll('pre > code')) addCopyButton(code);
  for (const a of content.querySelectorAll('a[href]:not(.wp-block-button__link)')) {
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
    desktop.addEventListener('change', fit);
    fit();
    if (location.hash) headings.find(h => '#' + encodeURIComponent(h.id) === location.hash)?.scrollIntoView();
  }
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
  addEventListener('scroll', update, {passive:true});
  addEventListener('resize', update);
  new ResizeObserver(update).observe(document.querySelector('article'));
  update();
})();

function addCopyButton(code) {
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
      await navigator.clipboard.writeText(code.innerText);
      btn.textContent = '✓ 已复制';
    } catch {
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
    if (!hljs.getLanguage(lang)) lang = 'plaintext';
    if (!code.childElementCount) {
      code.innerHTML = hljs.highlight(raw, {language:lang,ignoreIllegals:true}).value;
    }
    pre.dataset.syntax = lang === 'wincli' ? 'Windows CMD' : lang === 'plaintext' ? 'Text' : lang.toUpperCase();
  }
}
