"""Build the AXON site.

Usage:  python3 tools/axon-site/build.py <path-to-tailwindcss-v3-binary>
Env:    AXON_GA4=G-XXXXXXX   optional GA4 measurement ID (empty = analytics off)

Writes axon/index.html, axon/privacy.html, the Turkish guide pages (seo/pages.py -> axon/<slug>.html, axon/rehber.html),
axon/sitemap.xml, axon/assets/site.css and axon/assets/app.js.
"""
import datetime, hashlib, json, os, re, subprocess, sys

H = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(H, '..', '..', 'axon'))
SITE = 'https://axonaisystems.com'
EMAIL = 'venus@axonaisystems.com'
PHONE = '+905540248698'
GA4 = os.environ.get('AXON_GA4', '').strip()

# booking-engine strings, kept from the previous site (en + tr)
base = json.load(open(os.path.join(H, 'i18n_base.json')))
ENGINE_KEYS = ['rooms', 'dows', 'cal_in', 'cal_out', 'cal_n', 'up_to', 'spec1', 'spec2', 'spec3', 'b_empty', 'nights', 'night', 'b_room', 'b_extra',
               'b_ota', 'b_tax', 'b_total', 't_sold', 't_max', 't_hold', 'sold', 'leg_best', 'leg_peak', 'leg_sold', 'cal_hint', 'adults', 'reserve', 'frame_url']
engine = {l: {k: base[l][k] for k in ENGINE_KEYS} for l in ('en', 'tr')}

jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
        {'@type': 'Organization', '@id': SITE + '/#org', 'name': 'AXON Systems', 'url': SITE + '/', 'logo': SITE + '/images/favicon.svg',
         'email': EMAIL, 'telephone': PHONE, 'address': {'@type': 'PostalAddress', 'addressLocality': 'Istanbul', 'addressCountry': 'TR'},
         'description': 'Hotel management system (PMS) and AI guest communication for boutique hotels and guesthouses.'},
        {'@type': 'WebSite', '@id': SITE + '/#website', 'url': SITE + '/', 'name': 'AXON Systems', 'publisher': {'@id': SITE + '/#org'}, 'inLanguage': ['en', 'tr']},
        {'@type': 'Service', 'name': 'AXON PMS', 'provider': {'@id': SITE + '/#org'}, 'serviceType': 'Hotel property management system', 'areaServed': 'Worldwide'},
        {'@type': 'Service', 'name': 'AXON Hotel AI', 'provider': {'@id': SITE + '/#org'}, 'serviceType': 'AI guest communication for hotels', 'areaServed': 'Worldwide'}
    ]
}

css = os.path.join(OUT, 'assets', 'site.css')
os.makedirs(os.path.dirname(css), exist_ok=True)
subprocess.run([sys.argv[1], '-c', os.path.join(H, 'tailwind.config.js'), '-i', os.path.join(H, 'input.css'), '-o', css, '--minify'], check=True)
ver = hashlib.sha1(open(css, 'rb').read()).hexdigest()[:8]

js = open(os.path.join(H, 'app.js')).read()
js = js.replace('__EMAIL__', EMAIL).replace('__GA4__', GA4).replace('__ENGINE__', json.dumps(engine, ensure_ascii=False))
open(os.path.join(OUT, 'assets', 'app.js'), 'w').write(js)
jsver = hashlib.sha1(js.encode()).hexdigest()[:8]
syn = open(os.path.join(H, 'synapse.js')).read()
open(os.path.join(OUT, 'assets', 'synapse.js'), 'w').write(syn)
synver = hashlib.sha1(syn.encode()).hexdigest()[:8]
sysjs = open(os.path.join(H, 'systems.js')).read()
open(os.path.join(OUT, 'assets', 'systems.js'), 'w').write(sysjs)
sysver = hashlib.sha1(sysjs.encode()).hexdigest()[:8]
pajs = open(os.path.join(H, 'personal.js')).read()
open(os.path.join(OUT, 'assets', 'personal.js'), 'w').write(pajs)
paver = hashlib.sha1(pajs.encode()).hexdigest()[:8]

def fill(s):
    return (s.replace('__SITE__', SITE).replace('__EMAIL__', EMAIL).replace('__VER__', ver).replace('__JSVER__', jsver).replace('__SYNVER__', synver).replace('__SYSVER__', sysver).replace('__PAVER__', paver)
             .replace('__DATE__', datetime.date.today().strftime('%d %B %Y')).replace('__JSONLD__', json.dumps(jsonld, ensure_ascii=False)))

for name in ('page.html', 'privacy.html', 'panel.html'):
    page = fill(open(os.path.join(H, name)).read())
    for bad in ('—', '__'):
        assert bad not in page.replace('__', '') if bad == '__' else bad not in page, (name, bad)
    out = 'index.html' if name == 'page.html' else name
    open(os.path.join(OUT, out), 'w').write(page)
assert '—' not in js

# ---- Turkish SEO guide pages ----
import html, urllib.parse
sys.path.insert(0, os.path.join(H, 'seo'))
from pages import PAGES
tpl = open(os.path.join(H, 'seo', 'template.html')).read()
esc = lambda t: html.escape(t, quote=True)

def render(p, related_pages):
    faq = p.get('faq', [])
    faq_html = ''.join('<details class="faq-i"><summary>%s</summary><p>%s</p></details>' % (esc(q), esc(a)) for q, a in faq)
    faq_section = ('<section class="mt-14" aria-labelledby="sss"><h2 id="sss" class="font-display text-[24px] font-semibold text-ink">Sık sorulan sorular</h2>'
                   '<div class="mt-5 grid gap-3">%s</div></section>' % faq_html) if faq else ''
    rel = ''.join('<li><a class="text-gold hover:text-gold-soft" href="/%s">%s</a></li>' % (r['slug'], esc(r['h1'])) for r in related_pages)
    related_section = ('<section class="mt-14" aria-labelledby="ilgili"><h2 id="ilgili" class="font-display text-[20px] font-semibold text-ink">İlgili rehberler</h2>'
                       '<ul class="mt-4 grid gap-2.5 text-[15px]">%s</ul></section>' % rel) if rel else ''
    url = SITE + '/' + p['slug']
    graph = [
        {'@type': 'Article', 'headline': p['h1'], 'description': p['description'], 'inLanguage': 'tr', 'url': url, 'mainEntityOfPage': url,
         'author': {'@type': 'Organization', 'name': 'AXON Systems', 'url': SITE + '/'}, 'publisher': {'@type': 'Organization', 'name': 'AXON Systems', 'logo': {'@type': 'ImageObject', 'url': SITE + '/images/favicon.svg'}}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Ana sayfa', 'item': SITE + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': 'Rehber', 'item': SITE + '/rehber'},
            {'@type': 'ListItem', 'position': 3, 'name': p['eyebrow'], 'item': url}]}]
    if faq:
        graph.append({'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]})
    wa = urllib.parse.quote('Merhaba AXON, %s sayfasını okudum. AXON PMS demosu almak istiyorum.' % p['eyebrow'])
    out = (tpl.replace('{title}', esc(p['title'])).replace('{description}', esc(p['description'])).replace('{slug}', p['slug'])
              .replace('{eyebrow}', esc(p['eyebrow'])).replace('{h1}', esc(p['h1'])).replace('{lead}', esc(p['lead']))
              .replace('{body}', p['body']).replace('{faq_section}', faq_section).replace('{related_section}', related_section)
              .replace('{wa}', wa).replace('{jsonld}', json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False).replace('</', '<\\/')))
    out = fill(out)
    assert '—' not in out and '__' not in out and '{' + 'body}' not in out, p['slug']
    open(os.path.join(OUT, p['slug'] + '.html'), 'w').write(out)

for p in PAGES:
    render(p, [r for r in PAGES if r is not p][:4])
hub_body = '<ul>' + ''.join('<li><a href="/%s">%s</a><br>%s</li>' % (p['slug'], esc(p['h1']), esc(p['description'])) for p in PAGES) + '</ul>'
render({'slug': 'rehber', 'title': 'Küçük Otel ve Pansiyon Yönetimi Rehberi | AXON PMS',
        'description': 'Pansiyon ve butik otel işletmecileri için rehberler: otel programı seçimi, rezervasyon takibi, çift rezervasyonu önleme ve KBS misafir listesi.',
        'eyebrow': 'Rehber', 'h1': 'Küçük otel ve pansiyon yönetimi rehberi',
        'lead': 'Pansiyon ve butik otel işletmecileri için kısa, pratik rehberler. Her biri günlük işte karşılaşılan bir soruna odaklanır.',
        'body': hub_body}, [])

today = datetime.date.today().isoformat()
urls = [('/', '1.0'), ('/rehber', '0.7')] + [('/' + p['slug'], '0.8') for p in PAGES] + [('/privacy', '0.3')]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
sm += ''.join('  <url><loc>%s%s</loc><lastmod>%s</lastmod><priority>%s</priority></url>\n' % (SITE, u if u != '/' else '/', today, pr) for u, pr in urls)
sm += '</urlset>\n'
open(os.path.join(OUT, 'sitemap.xml'), 'w').write(sm)
print('ok css', ver, 'js', jsver)
