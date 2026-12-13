"""Check built HTML, all internal links, detail pages, SEO metadata and sitemap."""
import json
import sys
import re
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
output = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'public').resolve()
config = {'baseURL': re.search(r'^baseURL\s*=\s*"([^"\n]+)"', (ROOT / 'exampleSite/config.toml').read_text(), re.M).group(1)}
base = urlsplit(config['baseURL'])
prefix = base.path.rstrip('/')
class Document(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.tags = []
        self.ids = set()
        self.jsonld = []
        self.collect = False
        self.ldtext = ''
        self.feed(source)
    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        self.tags.append((tag, attrs))
        if 'id' in attrs:
            self.ids.add(attrs['id'])
        if tag == 'script' and attrs.get('type') == 'application/ld+json':
            self.collect, self.ldtext = True, ''
    def handle_data(self, data):
        if self.collect:
            self.ldtext += data
    def handle_endtag(self, tag):
        if tag == 'script' and self.collect:
            self.jsonld.append(json.loads(self.ldtext))
            self.collect = False
    def attrs(self, tag):
        return [a for t, a in self.tags if t == tag]

pages = {p: Document(p.read_text()) for p in output.rglob('*.html')}
errors = []
def check(ok, message):
    if not ok:
        errors.append(message)

def target_for(url, current):
    from urllib.parse import urljoin
    current_url = base.scheme + '://' + base.netloc + prefix + '/' + current.relative_to(output).as_posix()
    parsed = urlsplit(urljoin(current_url, url))
    if parsed.netloc != base.netloc:
        return None, parsed
    path = unquote(parsed.path)
    if prefix and not (path == prefix or path.startswith(prefix + '/')):
        return False, parsed
    path = path[len(prefix):].lstrip('/')
    target = output / path
    if target.is_dir():
        target /= 'index.html'
    return target, parsed

links = 0
for file, doc in pages.items():
    rel = file.relative_to(output).as_posix()
    # Hugo's redirect aliases are small refresh pages, not editorial content.
    alias = any(a.get('http-equiv', '').lower() == 'refresh' for a in doc.attrs('meta'))
    if alias:
        continue
    check(len(doc.attrs('body')) == 1, f'{rel}: expected one body')
    check(len(doc.attrs('h1')) == 1, f'{rel}: expected one h1')
    check(doc.attrs('html')[0].get('lang') == 'tr', f'{rel}: language must be Turkish')
    descriptions = [a for a in doc.attrs('meta') if a.get('name') == 'description']
    canonical = [a.get('href') for a in doc.attrs('link') if a.get('rel') == 'canonical']
    check(len(descriptions) == 1 and bool(descriptions[0].get('content')), f'{rel}: description missing')
    check(len(canonical) == 1 and canonical[0].startswith(config['baseURL']), f'{rel}: canonical missing/wrong domain')
    check(any(a.get('property') == 'og:url' and a.get('content') == canonical[0] for a in doc.attrs('meta')), f'{rel}: Open Graph URL mismatch')
    check(bool(doc.jsonld), f'{rel}: JSON-LD missing')
    for tag, attrs in doc.tags:
        ref = attrs.get('href') if tag in ('a', 'link') else attrs.get('src') if tag in ('script', 'img') else None
        if not ref or ref.startswith(('mailto:', 'tel:', 'data:', 'javascript:')):
            continue
        target, parsed = target_for(ref, file)
        if target is None:
            continue
        links += 1
        check(bool(target) and target.is_file(), f'{rel}: broken link {ref}')
        if target in pages and parsed.fragment and target != output / '404.html':
            check(unquote(parsed.fragment) in pages[target].ids, f'{rel}: missing anchor {ref}')
    check(not any(a.get('src', '').endswith(('app-mini.js', 'app-anim.js')) for a in doc.attrs('script')), f'{rel}: legacy search/sidebar script loaded')

catalog = json.loads((ROOT / 'exampleSite/data/webstack.json').read_text())
tools = [tool for group in catalog for term in group['list'] for tool in term['links']]
for tool in tools:
    file = output / tool['detail_path'] / 'index.html'
    check(file in pages, 'Missing tool detail: ' + tool['title'])
    if file in pages:
        doc = pages[file]
        check(any(a.get('href') == tool['url'] for a in doc.attrs('a')), 'Official URL missing: ' + tool['title'])
        check(any(item.get('@type') == 'SoftwareApplication' for item in doc.jsonld), 'Tool schema missing: ' + tool['title'])

sitemap = ET.parse(output / 'sitemap.xml')
locs = [node.text for node in sitemap.findall('.//{*}loc')]
check(len(locs) == len(set(locs)), 'Duplicate URLs in sitemap')
required = [config['baseURL']] + [config['baseURL'] + t['detail_path'] for t in tools]
required += [config['baseURL'] + p + '/' for p in ['about', 'arac-ekle', 'sponsorlu-listeleme', 'araclar']]
for url in required:
    check(url in locs, 'Missing sitemap URL: ' + url)
for url in locs:
    target, _ = target_for(url, output / 'index.html')
    check(bool(target) and target.is_file(), 'Broken sitemap URL: ' + url)
check(config['baseURL'] + 'sitemap.xml' in (output / 'robots.txt').read_text(), 'robots sitemap reference missing')
for slug in ['arac-ekle', 'sponsorlu-listeleme']:
    doc = pages[output / slug / 'index.html']
    check(any(a.get('id') == 'vd-application' for a in doc.attrs('form')), slug + ': application form missing')
    check(any(a.get('href', '').startswith('mailto:bilgi@veridostu.com') for a in doc.attrs('a')), slug + ': contact address missing')
for file, doc in pages.items():
    for tag, attrs in doc.tags:
        if tag == 'a' and 'Ücretsiz' in attrs.get('title', ''):
            check(attrs.get('href') == 'https://tools.veridostu.com/', str(file) + ': free tools destination incorrect')
if errors:
    print('\n'.join(errors[:80]))
    raise SystemExit(f'{len(errors)} checks failed')
print(f'OK: {len(pages)} HTML pages, {len(tools)} tool details, {links} internal references, {len(locs)} sitemap URLs.')
