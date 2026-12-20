'use strict';
const el=id=>document.getElementById(id);
const notice=message=>{el('notice').textContent=message;};
if (location.search==='?from=wp') {
  el('back').href='../?em_tools=list';
  el('back').title='全部工具';
  el('back').setAttribute('aria-label','全部工具');
}
el('to-top').onclick=()=>window.scrollTo(0,0);
function output(id,value) {
  const result=el(id);
  result.textContent=value;
  result.closest('.output').hidden=!value;
}

function convertPath(line,format) {
  const quoted=line.match(/^(\s*")(.+)("\s*)$/);
  if (quoted) return quoted[1]+convertPath(quoted[2],format)+quoted[3];
  const path=line.replaceAll('\\','/');
  if (/^[a-z][\w+.-]+:\/\//i.test(path)) throw Error('请输入文件路径，网址无需转换。');
  if (format==='slash') return path;
  if (format==='win') {
    if (path.startsWith('/') && !path.startsWith('//') && !/^\/mnt\/[a-z](\/|$)/i.test(path))
      throw Error('此 Linux 绝对路径没有对应的 Windows 盘符，请使用 /mnt/c/ 等挂载路径。');
    return path.replace(/^\/mnt\/([a-z])(?:\/|$)/i,(_,drive)=>drive.toUpperCase()+':/').replaceAll('/','\\');
  }
  if (path.startsWith('//') || /^[a-z]:(?!\/)/i.test(path))
    throw Error('WSL 转换需要完整盘符路径，网络共享请先自行挂载。');
  return path.replace(/^([a-z]):\//i,(_,drive)=>'/mnt/'+drive.toLowerCase()+'/');
}
function paths() {
  output('converted',el('paths').value.split('\n').map((s,i)=>{
    try { return convertPath(s,el('format').value); }
    catch(error) { throw Error('第 '+(i+1)+' 行，'+error.message); }
  }).join('\n'));
}

function guid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;
  bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return hex.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,'$1-$2-$3-$4-$5');
}
let ids=[];
function displayIds() {
  output('ids',ids.map(id=>{
    if (el('upper').checked) id=id.toUpperCase();
    if (el('shape').value==='compact') return id.replaceAll('-','');
    return el('shape').value==='braces'?'{'+id+'}':id;
  }).join('\n'));
}
function generate() {
  const n=Number(el('amount').value);
  if (!Number.isInteger(n) || n<1 || n>100) return notice('请输入 1 到 100 之间的整数。');
  ids=Array.from({length:n},guid);
  displayIds();
  notice('');
}
if (el('generate')) {
  el('generate').onclick=generate;
  el('amount').onkeydown=e=>{if (e.key==='Enter') generate();};
  el('shape').onchange=el('upper').onchange=displayIds;
}

const segmenter=globalThis.Intl?.Segmenter && new Intl.Segmenter('zh',{granularity:'grapheme'});
function count() {
  const s=el('text').value;
  let length=0,visible=0;
  for (const part of segmenter ? segmenter.segment(s) : s) {
    length++;
    if (!/^\s+$/u.test(part.segment ?? part)) visible++;
  }
  const stats={
    '汉字':(s.match(/\p{Script=Han}/gu)||[]).length,
    '英文单词':(s.match(/[a-z]+(?:['’-][a-z]+)*/gi)||[]).length,
    '字符总数':length,'非空白字符':visible,
    '行数':s?s.split('\n').length:0,'UTF-8 字节':new TextEncoder().encode(s).length
  };
  el('stats').replaceChildren(...Object.entries(stats).map(([title,n])=>{
    const cell=document.createElement('div');
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=title;
    dd.textContent=n.toLocaleString('zh-CN');
    cell.append(dt,dd);
    return cell;
  }));
}

// Load the local release history only when the Windows tool opens.
let loadingHistory=false;
function lookup() {
  const message=el('matches');
  const table=el('releases').closest('table');
  const details=el('updates');
  details.replaceChildren();
  table.hidden=true;
  if (!window.windowsHistory) {
    if (loadingHistory) return;
    loadingHistory=true;
    message.textContent='正在加载本地版本库…';
    const script=document.createElement('script');
    script.src='windows-data.js';
    script.onload=()=>{loadingHistory=false;lookup();};
    script.onerror=()=>{
      loadingHistory=false;
      message.textContent='版本库加载失败，请刷新或查看微软发布信息。';
    };
    document.head.append(script);
    return;
  }
  const raw=el('build').value.normalize('NFKC').toUpperCase().trim();
  const query=raw.replace(/WINDOWS|WIN|版本|操作系统|内部|构建|BUILD|号|\bOS\b|[:()]/g,' ')
    .replace(/\b10\.0\.(?=\d{5}\b)/g,'').replace(/KB\s+(\d+)/g,'KB$1').trim();
  const tokens=query.split(/\s+/).filter(Boolean);
  const full=tokens.find(t=>/^\d{5}\.\d+$/.test(t));
  const article=tokens.find(t=>/^KB\d+$/.test(t));
  const rows=[];
  for (const [system,version,build,updates] of window.windowsHistory) {
    if (!tokens.every(t=>t===article || [String(system),version,build].includes(t===full?t.split('.')[0]:t))) continue;
    const hits=updates.filter(([number,,kb])=>(!full || number===full) && (!article || article==='KB'+kb));
    if (article && !hits.length) continue;
    rows.push([system,version,build]);
    if (!full && !article) continue;
    for (const [number,date,kb,type] of hits) {
      const card=document.createElement('div');
      const title=document.createElement('strong');
      title.textContent='Windows '+system+' · '+version;
      const info=document.createElement('p');
      info.textContent='构建 '+number+' · '+date+(type==='OOB'?' · 带外更新':'');
      const link=document.createElement('a');
      link.href='https://support.microsoft.com/help/'+kb;
      link.target='_blank';
      link.rel='noopener';
      link.textContent='KB'+kb+' · 微软更新说明 ↗';
      card.append(title,info,link);
      details.append(card);
    }
  }
  el('releases').replaceChildren(...rows.map(([system,version,build])=>{
    const tr=document.createElement('tr');
    for (const value of ['Windows '+system,version,build]) tr.insertCell().textContent=value;
    return tr;
  }));
  if (details.childElementCount) {
    message.textContent=article?'匹配到 '+details.childElementCount+' 条更新':'完整构建号匹配';
  } else if (rows.length) {
    table.hidden=false;
    message.textContent=full?'仅匹配基础版本，未收录 '+full+' 的补丁记录。':'共 '+rows.length+' 个匹配版本';
  } else {
    message.textContent='未收录该版本或输入条件不一致，请核对后查看微软发布信息。';
  }
}
if (el('examples')) el('examples').onclick=e=>{
  if (e.target.matches('mdui-button')) {el('build').value=e.target.textContent; lookup();}
};

function unicode(s,mode) {
  const hex=n=>n.toString(16).toUpperCase().padStart(4,'0');
  if (mode==='escape') return s.split('').map(c=>'\\u'+hex(c.charCodeAt(0))).join('');
  if (mode!=='decode') return Array.from(s,c=>{
    const code=hex(c.codePointAt(0));
    return mode==='point'?'U+'+code:'\\u{'+code+'}';
  }).join(mode==='point'?' ':'');
  const compact=s.replace(/(U\+[\da-f]{1,6})[ \t]+(?=U\+[\da-f])/gi,'$1');
  const decoded=compact.replace(/\\u\{([\da-f]+)\}|\\u([\da-f]{4})|U\+([\da-f]+)|\\u|U\+/gi,(token,brace,unit,point)=>{
    if (unit) return String.fromCharCode(parseInt(unit,16));
    const code=parseInt(brace||point,16);
    if (!Number.isInteger(code) || code>0x10FFFF || (code>=0xD800 && code<=0xDFFF))
      throw Error('无效的 Unicode 码点或转义序列，请检查输入。');
    return String.fromCodePoint(code);
  });
  if (/[\uD800-\uDFFF]/u.test(decoded)) throw Error('UTF-16 代理项不完整，请检查转义序列。');
  return decoded;
}
function convertUnicode() { output('result',unicode(el('source').value,el('direction').value)); }
if (el('swap')) el('swap').onclick=()=>{
  if (!el('result').textContent) return;
  el('source').value=el('result').textContent;
  el('direction').value=el('direction').value==='decode'?'point':'decode';
  refresh();
};

function refresh() {
  const tool=document.querySelector('section:not([hidden])').dataset.tool;
  notice('');
  try {
    ({path:paths,count,windows:lookup,unicode:convertUnicode,guid:displayIds})[tool]();
  } catch(error) {
    const result=document.querySelector('section:not([hidden]) pre');
    if (result) output(result.id,'');
    notice(error.message);
  }
}
for (const id of ['paths','text','build','source']) if (el(id)) el(id).oninput=refresh;
for (const id of ['direction','format']) if (el(id)) el(id).onchange=refresh;
for (const button of document.querySelectorAll('[data-run]')) button.onclick=refresh;
for (const button of document.querySelectorAll('[data-clear]')) button.onclick=()=>{
  const input=el(button.dataset.clear);
  input.value='';
  input.focus();
  refresh();
};
for (const button of document.querySelectorAll('[data-copy]')) button.onclick=async()=>{
  const result=el(button.dataset.copy);
  const value=result.id==='stats'
    ? [...result.children].map(row=>row.firstChild.textContent+' '+row.lastChild.textContent).join('\n')
    : result.textContent;
  if (!value) return;
  try { await navigator.clipboard.writeText(value); SiteUI.showSnackbar('已复制结果'); }
  catch {
    const range=document.createRange();
    range.selectNodeContents(result);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    notice('已选中结果，请手动复制。');
  }
};
function openTool() {
  const sections=[...document.querySelectorAll('[data-tool]')];
  const current=sections.find(s=>s.dataset.tool===location.hash.slice(1)) || sections[0];
  for (const section of sections) section.hidden=section!==current;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash==='#'+current.dataset.tool || link.pathname.endsWith('/'+current.dataset.tool+'.html')) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if (sections.length>1) document.title=current.querySelector('h1').textContent+' · ecomter';
  document.querySelector('mdui-top-app-bar-title').textContent=current.querySelector('h1').textContent;
  if (current.dataset.tool==='guid' && !ids.length) generate();
  refresh();
}
window.addEventListener('hashchange',openTool);
openTool();

if (document.documentElement.classList.contains('embedded') && window.frameElement) {
  const panel=document.querySelector('.tools');
  new ResizeObserver(()=>{
    window.frameElement.style.height=Math.ceil(panel.getBoundingClientRect().height)+2+'px';
  }).observe(panel);
}
