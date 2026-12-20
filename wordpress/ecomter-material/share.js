// Loaded only when a reader opens the share sheet.
import {paths} from './share-icons.js';

const destinations = [
  ['wechat','微信','#07b65b'],
  ['qq','QQ','#1296db','https://connect.qq.com/widget/shareqq/index.html'],
  ['sinaweibo','微博','#e52e32','https://service.weibo.com/share/share.php'],
  ['qzone','QQ 空间','#f4ab13','https://sns.qzone.qq.com/cgi-bin/qzshare/cgi_qzshare_onekey'],
  ['zhihu','知乎','#1769ff',null,'https://www.zhihu.com/creator'],
  ['bilibili','B 站','#ed7299',null,'https://t.bilibili.com/'],
  ['tiktok','抖音','#17171b',null,'https://creator.douyin.com/'],
  ['xiaohongshu','小红书','#ff2442',null,'https://creator.xiaohongshu.com/']
];

function logo(id,color) {
  return '<span class="share-logo" style="--brand:'+color+'"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="'+paths[id]+'"/></svg></span>';
}

function articleText(article) {
  const content = article.querySelector('.entry-content').cloneNode(true);
  content.querySelectorAll('button,script,style,iframe,form,[hidden],[aria-hidden=true]').forEach(el => el.remove());
  content.querySelectorAll('br').forEach(el => el.replaceWith('\n'));
  content.querySelectorAll('td,th').forEach(el => el.append('\t'));
  content.querySelectorAll('p,li,pre,blockquote,div,h1,h2,h3,h4,h5,h6,tr').forEach(el => el.append('\n'));
  return content.textContent.trim().replace(/\n{3,}/g,'\n\n');
}

// Keep previews in memory only for the lifetime of the mounted article.
const previews = new WeakMap();
export function openShare(button,anchorDialog) {
  if (document.querySelector('.em-sharing[open]')) return;
  const url = new URL(button.dataset.url,location.href).href;
  const article = button.closest('article');
  const title = article.querySelector('h1').innerText.trim() || '未命名文章';
  const body = articleText(article);
  const summary = button.dataset.summary || body.slice(0,175);
  const sheet = document.createElement('dialog');
  sheet.className = 'em-panel sheet em-sharing';
  sheet.setAttribute('aria-label','分享文章');
  sheet.innerHTML = `
    <div class="panel-title"><strong>分享文章</strong><button aria-label="关闭" autofocus><mdui-icon name="close"></mdui-icon></button></div>
    <div class="share-layout">
      <div class="share-actions">
        <div class="share-home">
          <div class="share-grid" role="group" aria-label="分享平台"></div>
          <div class="share-shortcuts">
            <button data-copy><mdui-icon name="link"></mdui-icon>复制链接</button>
            <button data-ai><mdui-icon name="auto_awesome"></mdui-icon>发给 AI</button>
            <button data-native hidden><mdui-icon name="share"></mdui-icon>更多</button>
          </div>
        </div>
        <div class="share-detail" hidden>
          <button class="share-back"><mdui-icon name="arrow_back"></mdui-icon>全部平台</button>
          <div class="share-target"></div>
        </div>
        <div class="share-notice" role="status"></div>
        <textarea class="share-manual" aria-label="手动复制内容" readonly hidden></textarea>
      </div>
      <div class="share-images">
        <div class="share-format" role="group" aria-label="分享图类型">
          <button data-format="summary">摘要海报</button>
          <button data-format="full">全文长图</button>
        </div>
        <div class="share-result" aria-live="polite"></div>
      </div>
    </div>`;
  const find = selector => sheet.querySelector(selector);
  const home = find('.share-home');
  const detail = find('.share-detail');
  const target = find('.share-target');
  const notice = find('.share-notice');
  const manual = find('.share-manual');
  const result = find('.share-result');
  const blobs = [];
  const code = makeCode(url);
  let opener, markdownUrl;
  sheet.onclose = () => {
    blobs.forEach(src => URL.revokeObjectURL(src));
    if (markdownUrl) URL.revokeObjectURL(markdownUrl);
    sheet.remove();
  };
  sheet.onclick = e => {
    if (e.target.closest('.panel-title button')) sheet.close();
    if (e.target !== sheet) return;
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close();
  };
  async function copy(text,message) {
    manual.hidden = true;
    try {
      await navigator.clipboard.writeText(text);
      notice.textContent = message;
    } catch {
      notice.textContent = '请手动复制下方内容';
      manual.hidden = false;
      manual.value = text;
      manual.select();
    }
  }
  function switchPane(source) {
    notice.textContent = '';
    manual.hidden = true;
    target.replaceChildren();
    home.hidden = !!source;
    detail.hidden = !source;
    sheet.scrollTop = 0;
    if (source) {
      opener = source;
      find('.share-back').focus({preventScroll:true});
    } else opener.focus({preventScroll:true});
  }
  find('.share-back').onclick = () => switchPane(null);
  find('[data-copy]').onclick = () => copy(url,'已复制原文链接');
  const native = find('[data-native]');
  native.hidden = !navigator.share;
  native.onclick = async () => {
    try { await navigator.share({title,url}); }
    catch (error) { if (error.name !== 'AbortError') notice.textContent = '系统分享不可用，请复制链接'; }
  };

  // Only platforms with a web share composer receive URL parameters.
  for (const [id,name,color,endpoint,creator] of destinations) {
    const item = document.createElement(endpoint ? 'a' : 'button');
    item.dataset.platform = id;
    item.innerHTML = logo(id,color) + name;
    find('.share-grid').append(item);
    if (endpoint) {
      item.href = endpoint + '?' + new URLSearchParams({url,title});
      item.target = '_blank';
      item.rel = 'noopener noreferrer';
      item.title = '在新窗口分享到' + name;
      continue;
    }
    item.onclick = async () => {
      switchPane(item);
      target.innerHTML = '<div class="share-brand">'+logo(id,color)+name+'</div>';
      if (id === 'wechat') {
        target.insertAdjacentHTML('beforeend','<p>用微信扫一扫，或保存分享图发给好友。</p><button>复制原文链接</button>');
        target.querySelector('button').onclick = () => copy(url,'已复制链接，可粘贴到微信');
        const qr = await code;
        if (opener !== item || !sheet.open || detail.hidden) return;
        if (!qr) {
          target.querySelector('p').textContent = '请复制链接或保存分享图发给微信好友。';
          return;
        }
        const img = new Image();
        img.alt = '微信扫描打开原文';
        img.src = qr.createDataURL(6,24);
        target.querySelector('p').before(img);
      } else {
        target.insertAdjacentHTML('beforeend','<p></p><div class="share-shortcuts"><button>复制文案</button><a target="_blank" rel="noopener noreferrer">前往发布 ↗</a></div>');
        target.querySelector('p').textContent = '复制标题、摘要和链接，前往'+name+'粘贴发布。也可保存分享图后上传。';
        target.querySelector('button').onclick = () => copy([title,summary,url].join('\n\n'),'已复制，可粘贴到'+name);
        target.querySelector('a').href = creator;
      }
    };
  }
  find('[data-ai]').onclick = e => {
    switchPane(e.currentTarget);
    target.innerHTML = `
      <div class="share-brand"><mdui-icon name="auto_awesome"></mdui-icon>发给 AI</div>
      <p>复制标题、原文链接和正文，粘贴到你使用的 AI 助手中。也可以把 Markdown 文件交给 Agent。</p>
      <div class="share-shortcuts"><button>复制全文</button><a download="article.md">下载 .md</a></div>`;
    const markdown = '# '+title+'\n\n原文：<'+url+'>\n\n'+body+'\n';
    target.querySelector('button').onclick = () => copy(markdown,'已复制全文，可粘贴到 AI 助手');
    markdownUrl ||= URL.createObjectURL(new Blob([markdown],{type:'text/markdown;charset=utf-8'}));
    target.querySelector('a').href = markdownUrl;
  };
  const formats = sheet.querySelectorAll('[data-format]');
  let generation = 0;
  async function preview(format) {
    const id = ++generation;
    for (const choice of formats) choice.setAttribute('aria-pressed',choice.dataset.format === format);
    while (blobs.length) URL.revokeObjectURL(blobs.pop());
    result.setAttribute('aria-busy','true');
    result.textContent = '正在生成分享图…';
    const font = getComputedStyle(article.querySelector('.entry-content')).fontFamily;
    const accent = button.dataset.accent || window.SiteUI.color || '#514784';
    const key = font + accent;
    if (previews.get(button)?.key !== key) previews.set(button,{key});
    const cache = previews.get(button);
    const cancelled = () => !sheet.open || id !== generation;
    try {
      if (!cache[format]) {
        const text = format === 'summary' ? summary : body;
        const meta = {
          scan:button.dataset.scan, site:button.dataset.site || location.hostname,
          date:article.querySelector('time')?.dateTime.slice(0,10) || '',
          accent, font, url:new URL(url).href
        };
        const [cover, qr] = await Promise.all([
          loadCover(button.dataset.cover), code, document.fonts.ready
        ]);
        if (cancelled()) return;
        const pages = layout(title,text,font,!!cover);
        const generated = [];
        for (const [i,page] of pages.entries()) {
          const blob = await draw(page,i+1,pages.length,meta,i ? null : cover,qr);
          if (cancelled()) return;
          if (!blob) throw Error();
          generated.push(blob);
        }
        cache[format] = generated;
      }
      result.replaceChildren();
      for (const [i,blob] of cache[format].entries()) {
        const img = new Image();
        img.alt = title + ' · 第 ' + (i+1) + ' 张';
        img.loading = i ? 'lazy' : 'eager';
        img.src = URL.createObjectURL(blob);
        blobs.push(img.src);
        const link = document.createElement('a');
        link.href = img.src;
        link.download = 'article-' + format + '-' + (i+1) + '.png';
        link.textContent = '保存图片' + (cache[format].length > 1 ? ' '+(i+1)+' / '+cache[format].length : '');
        const poster = format === 'summary';
        const frame = document.createElement(poster ? 'button' : 'div');
        frame.className = 'share-preview';
        if (poster) {
          frame.setAttribute('aria-label','放大查看完整摘要海报');
          frame.setAttribute('aria-haspopup','dialog');
          frame.onclick = () => openPoster(sheet,img,link);
        } else {
          frame.tabIndex = 0;
          frame.setAttribute('role','region');
          frame.setAttribute('aria-label','全文长图，可滚动查看');
        }
        frame.append(img);
        result.append(frame,link);
      }
    } catch {
      if (!cancelled()) result.textContent = '生成失败，请复制链接分享';
    } finally {
      if (id===generation) result.removeAttribute('aria-busy');
    }
  }
  for (const choice of formats) choice.onclick = () => {
    if (choice.getAttribute('aria-pressed') !== 'true') preview(choice.dataset.format);
  };
  document.body.append(sheet);
  sheet.showModal();
  anchorDialog?.(sheet,button);
  preview('summary');
}

function openPoster(sheet,img,download) {
  const viewer = document.createElement('dialog');
  viewer.className = 'share-viewer';
  viewer.setAttribute('aria-label','摘要海报大图');
  viewer.innerHTML = '<button autofocus aria-label="关闭大图"><mdui-icon name="close"></mdui-icon></button>';
  viewer.append(img.cloneNode(),download.cloneNode(true));
  viewer.onclick = event => {
    if (!event.target.closest('a')) viewer.close();
  };
  viewer.onclose = () => viewer.remove();
  sheet.append(viewer);
  viewer.showModal();
}

async function loadCover(src) {
  if (!src) return null;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  return Promise.race([
    img.decode().then(() => img).catch(() => null),
    new Promise(resolve => setTimeout(() => resolve(null),2500))
  ]);
}

async function makeCode(url) {
  try {
    const {qrcode} = await import('./qrcode.js');
    const qr = qrcode(0,'M');
    qr.addData(url);
    qr.make();
    return qr.getModuleCount() <= 117 ? qr : null;
  } catch { return null; }
}

// Bound canvas size for mobile Safari. Keep the complete text across pages.
function layout(title,text,family,cover) {
  const ctx = document.createElement('canvas').getContext('2d');
  const pages = [[]];
  let y = cover ? 600 : 164;
  function paragraph(value,font,height,color) {
    ctx.font = font;
    function flush(line) {
      if (y + height > 7350) { pages.push([]); y = 140; }
      pages[pages.length-1].push({line,y,font,color});
      y += height;
    }
    let line = '';
    for (const char of value) {
      if (ctx.measureText(line + char).width > 820) { flush(line); line = ''; }
      line += char;
    }
    if (line) flush(line);
    y += 24;
  }
  paragraph(title,'bold 56px '+family,80,'#202229');
  for (const line of text.split(/\n+/)) {
    if (line.trim()) paragraph(line.trim(),'36px '+family,60,'#30323a');
  }

  return pages;
}

function draw(page,index,count,meta,cover,qr) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  const footer = page[page.length-1].y + 132;
  canvas.height = footer + 332;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = meta.accent;
  ctx.fillRect(0,0,960,16);
  ctx.fillRect(70,62,12,36);
  ctx.fillStyle = '#272730';
  ctx.font = 'bold 32px ' + meta.font;
  ctx.fillText(meta.site,102,90,530);
  ctx.font = '28px ' + meta.font;
  ctx.textAlign = 'right';
  ctx.fillText(meta.date,890,90);
  ctx.textAlign = 'left';
  if (cover) {
    const scale = Math.max(820/cover.naturalWidth,400/cover.naturalHeight);
    const w = cover.naturalWidth*scale, h = cover.naturalHeight*scale;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(70,142,820,400,36);
    else ctx.rect(70,142,820,400);
    ctx.clip();
    ctx.drawImage(cover,480-w/2,342-h/2,w,h);
    ctx.restore();
  }
  ctx.textBaseline = 'top';
  for (const row of page) {
    ctx.fillStyle = row.color;
    ctx.font = row.font;
    ctx.fillText(row.line,70,row.y);
  }
  ctx.fillStyle = meta.accent;
  ctx.globalAlpha = .1;
  ctx.fillRect(0,footer,960,332);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#252530';
  ctx.font = 'bold 36px ' + meta.font;
  ctx.fillText(qr ? meta.scan : '原文链接',70,footer+85);
  ctx.font = '26px ' + meta.font;
  const host = new URL(meta.url).host;
  const caption = qr ? (ctx.measureText(host).width > 476 ? '长按识别二维码' : host) : meta.url;
  ctx.fillText(caption,70,footer+156,qr ? 476 : 820);
  if (count > 1) ctx.fillText(index+' / '+count,70,footer+218);
  if (qr) {
    const n = qr.getModuleCount();
    const cell = Math.floor(280/(n+8));
    const left = 754 - Math.floor(n*cell/2), top = footer + 166 - Math.floor(n*cell/2);
    ctx.fillStyle = 'white';
    ctx.fillRect(614,footer+26,280,280);
    ctx.fillStyle = 'black';
    for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
      if (qr.isDark(y,x)) ctx.fillRect(left+x*cell,top+y*cell,cell,cell);
    }
  }
  return new Promise(resolve => canvas.toBlob(blob => {
    canvas.width = 0;
    resolve(blob);
  },'image/png'));
}
