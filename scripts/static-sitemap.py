"""Build crawl files for the standalone static site, outside the WordPress root."""
import argparse
import shutil
from html import escape
import json
import re
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('origin', help='Public site origin, including https://')
parser.add_argument('output', type=Path, help='Static deployment staging directory')
args = parser.parse_args()
site = urlsplit(args.origin)
if (site.scheme not in ('http', 'https') or not site.hostname or site.username
        or site.path not in ('', '/') or site.query or site.fragment):
    parser.error('Expected a public origin without a subpath, query or fragment')
if (args.output / 'wp-includes').exists():
    parser.error('WordPress supplies its own sitemap and robots.txt')
base = args.origin.rstrip('/') + '/'
root = ET.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
# Render a distinct crawlable document for each static tool. The shared
# switcher remains available for incoming legacy links with fragments.
src = Path(__file__).resolve().parents[1]
if args.output.resolve() == src:
    parser.error('Use a staging directory, not the repository root')
out = args.output / 'utilities'
out.mkdir(parents=True, exist_ok=True)
for folder in ('assets', 'lib'):
    shutil.copytree(src / folder, args.output / folder, dirs_exist_ok=True)
for name in ('mdui/mdui.css', 'mdui/mdui.global.js', 'mdui/LICENSE', 'tools.html',
             'utilities/tools.css', 'utilities/tools.js', 'utilities/windows-data.js'):
    target = args.output / name
    target.parent.mkdir(exist_ok=True)
    shutil.copyfile(src / name, target)
template = (src / 'utilities/index.html').read_text(encoding='utf-8')
catalog = json.loads((src / 'utilities/catalog.json').read_text(encoding='utf-8'))
project = json.loads((src / 'utilities/ecombox.json').read_text(encoding='utf-8'))
pages = ['', 'tools.html', 'utilities/index.html']


def render(item, path, body, schema):
    url = base + path
    title = escape(item['seo_title']) + ' · ecomter'
    summary = escape(item['summary'])
    schema.update({'@context': 'https://schema.org', 'url': url, 'name': item['title'],
                   'description': item['summary'], 'inLanguage': 'zh-CN', 'applicationCategory': 'UtilitiesApplication'})
    data = json.dumps(schema, ensure_ascii=False).replace('<', r'\u003c')
    meta = f"""<title>{title}</title>
<link rel="canonical" href="{escape(url)}">
<meta name="description" content="{summary}">
<meta property="og:title" content="{title}">
<meta property="og:type" content="website">
<meta property="og:description" content="{summary}">
<meta property="og:url" content="{escape(url)}">
<script type="application/ld+json">{data}</script>"""
    page = template[:template.index('<title>')] + meta + template[template.index('  <script>'):template.index('  <main')]
    page += '<main class="tools">' + body + template[template.index('  </main>'):]
    if schema['@type'] == 'SoftwareApplication':
        page = page.replace('<script defer src="tools.js"></script>', '').replace('>实用工具<', '>eComBox<')
        page = page.replace('id="to-top"', 'href="#top"')
    (args.output / path).write_text(page, encoding='utf-8')
    pages.append(path)


nav = '<nav aria-label="工具与项目">' + ''.join(
    f'<a href="{item["id"]}.html">{escape(item["title"])}</a>' for item in catalog
) + '<a href="ecombox.html">eComBox</a></nav>'
for item in catalog:
    key = item['id']
    section = re.search(r'<section(?: hidden)? data-tool="' + re.escape(key) + r'">.*?</section>', template, re.S)
    if not section or not re.fullmatch('[a-z0-9-]+', key):
        raise ValueError(key)
    heading, *paragraphs = item['guide']
    body = nav + section[0].replace('<section hidden', '<section') + '<div id="notice" role="status"></div>'
    body += '<h2>' + escape(heading) + '</h2>' + ''.join('<p>' + escape(t) + '</p>' for t in paragraphs)
    render(item, 'utilities/' + key + '.html', body, {'@type': 'WebApplication', 'operatingSystem': 'Any'})

body = '<h1>eComBox 简易工具箱</h1><p>' + escape(project['summary']) + '</p>'
body += '<nav>' + ''.join(f'<a href="{escape(link)}">{escape(label)} ↗</a>' for label, link in project['links'].items()) + '</nav>'
body += ''.join(f'<h2>{escape(name)}</h2><p>{escape(text)}</p>' for name, text in project['features'])
render(project, 'utilities/ecombox.html', body, {'@type': 'SoftwareApplication', 'operatingSystem': 'Windows',
       'installUrl': next(iter(project['links'].values())), 'sameAs': list(project['links'].values())})
home = (src / 'index.html').read_text(encoding='utf-8')
home = home.replace('</mdui-icon>eComBox</h3>', '</mdui-icon><a href="utilities/ecombox.html">eComBox ↗</a></h3>')
(args.output / 'index.html').write_text(home, encoding='utf-8')
# Preserve old bookmarks without duplicating the first tool at the catalog URL.
redirect = """<script>
const legacy = location.hash.slice(1);
if (document.querySelector('nav a[href="' + CSS.escape(legacy) + '.html"]')) {
  location.replace(legacy + '.html');
}
</script>"""
listing = template[:template.index('  <main')] + '<main class="tools"><h1>在线工具与项目</h1>' + nav
listing += '<a href="../tools.html">哈希与加密 →</a>' + redirect + template[template.index('  </main>'):]
listing = listing.replace('<script defer src="tools.js"></script>', '').replace('id="to-top"', 'href="#top"')
(out / 'index.html').write_text(listing, encoding='utf-8')
for page in pages:
    ET.SubElement(ET.SubElement(root, 'url'), 'loc').text = base + page
ET.ElementTree(root).write(args.output / 'sitemap.xml', encoding='utf-8', xml_declaration=True)
rules = (Path(__file__).resolve().parents[1] / 'robots.txt').read_text(encoding='utf-8')
(args.output / 'robots.txt').write_text(rules.rstrip() + '\n\nSitemap: ' + base + 'sitemap.xml\n', encoding='utf-8')
