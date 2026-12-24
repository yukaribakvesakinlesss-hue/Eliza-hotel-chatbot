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

for name in ('page.html', 'privacy.html', 'panel.html', '404.html'):
    page = fill(open(os.path.join(H, name)).read())
    for bad in ('—', '__'):
        assert bad not in page.replace('__', '') if bad == '__' else bad not in page, (name, bad)
    out = 'index.html' if name == 'page.html' else name
    open(os.path.join(OUT, out), 'w').write(page)
assert '—' not in js

# ---- SEO guide pages (Turkish: seo/pages.py, English: seo/pages_en.py) ----
import html, urllib.parse
sys.path.insert(0, os.path.join(H, 'seo'))
from pages import PAGES
from pages_en import PAGES_EN
from pages_el import PAGES_EL
tpl = open(os.path.join(H, 'seo', 'template.html')).read()
esc = lambda t: html.escape(t, quote=True)
UI = {
 'tr': dict(lang='tr', og_locale='tr_TR', hub='rehber', t_nav='Ana menü', t_home_label='AXON Systems, ana sayfa', t_demo_short='Ücretsiz demo alın',
            t_crumbs='Konum', t_home='Ana sayfa', t_guide='Rehber', t_aside_h='Kendi odalarınızla 15 dakikalık demo',
            t_aside_p='Rezervasyon, check-in / check-out, oda durumu, misafir hesabı ve KBS misafir listesi tek ekranda. Kurulumu ve eğitimi biz yapıyoruz.',
            t_quote='AXON AI otelimizi sadece yönetmiyor; onu daha akıllıca işletmemize yardım ediyor. Rezervasyondan misafir yönetimine ve günlük operasyona kadar her şey daha bağlantılı, düzenli ve verimli.',
            t_demo='Ücretsiz demo isteyin', t_wa="WhatsApp'tan yazın", t_privacy='Gizlilik', t_other_lang='<a href="/en/guides" class="hover:text-ink" hreflang="en">English</a>',
            t_faq='Sık sorulan sorular', t_rel='İlgili rehberler',
            price=('AXON PMS', 'ayda 79 $', 'Suite (PMS + asistan)', 'ayda 129 $', 'Kurulum', 'bir kez 100 $', 'Fiyatlara KDV dahil değildir.', 'Paketleri karşılaştırın'),
            wa='Merhaba AXON, %s sayfasını okudum. AXON PMS demosu almak istiyorum.',
            home_href='/', demo_href='/#contact', pms_href='/#axon-pms', pricing_href='/#pricing', extra_links=()),
 'en': dict(lang='en', og_locale='en_US', hub='en/guides', t_nav='Main menu', t_home_label='AXON Systems, home', t_demo_short='Get a free demo',
            t_crumbs='Breadcrumb', t_home='Home', t_guide='Guides', t_aside_h='A 15-minute demo with your own rooms',
            t_aside_p='Reservations, check-in and check-out, room status, housekeeping and guest bills on one screen. We do the setup and train your team.',
            t_quote="AXON AI doesn't just manage our hotel; it helps us run it smarter. From reservations to guest management and daily operations, everything feels more connected, organized, and efficient.",
            t_demo='Request a free demo', t_wa='Message us on WhatsApp', t_privacy='Privacy', t_other_lang='<a href="/rehber" class="hover:text-ink" hreflang="tr">Türkçe</a>',
            t_faq='Frequently asked questions', t_rel='Related guides',
            price=('AXON PMS', '79 $ / month', 'Suite (PMS + assistant)', '129 $ / month', 'Setup', '100 $ one-time', 'Prices exclude VAT.', 'Compare packages'),
            wa='Hi AXON, I read your %s guide and would like an AXON PMS demo.',
            home_href='/', demo_href='/#contact', pms_href='/#axon-pms', pricing_href='/#pricing', extra_links=()),
 'el': dict(lang='el', og_locale='el_GR', hub='el', t_nav='Κύριο μενού', t_home_label='AXON Systems, αρχική σελίδα', t_demo_short='Δωρεάν demo',
            t_crumbs='Διαδρομή', t_home='Αρχική', t_guide='Οδηγοί', t_aside_h='Demo 15 λεπτών με τα δικά σας δωμάτια',
            t_aside_p='Κρατήσεις, check-in και check-out, κατάσταση δωματίων, καθαριότητα και λογαριασμοί επισκεπτών σε μία οθόνη. Εμείς κάνουμε τη ρύθμιση και εκπαιδεύουμε την ομάδα σας.',
            t_quote="AXON AI doesn't just manage our hotel; it helps us run it smarter. From reservations to guest management and daily operations, everything feels more connected, organized, and efficient.",
            t_demo='Ζητήστε δωρεάν demo', t_wa='Στείλτε μας στο WhatsApp', t_privacy='Απόρρητο', t_other_lang='<a href="/en/guides" class="hover:text-ink" hreflang="en">English</a>',
            t_faq='Συχνές ερωτήσεις', t_rel='Σχετικοί οδηγοί',
            price=('AXON PMS', '79 $ / μήνα', 'Suite (PMS + βοηθός)', '129 $ / μήνα', 'Εγκατάσταση', '100 $ εφάπαξ', 'Οι τιμές δεν περιλαμβάνουν ΦΠΑ.', 'Σύγκριση πακέτων'),
            wa='Γεια σας AXON, διάβασα τη σελίδα «%s» και θα ήθελα ένα demo του AXON PMS.',
            home_href='/el', demo_href='/el/demo', pms_href='/el/pms-xenodocheiou', pricing_href='/el/times',
            extra_links=(('/el/pms-xenodocheiou', 'AXON PMS'), ('/el/times', 'Τιμές'), ('/el/demo', 'Demo'))),
}
def price_box(u):
    a, b, c, d, e, f, g, h = u['price']
    cell = '<div class="rounded-xl border border-white/[0.08] px-4 py-3"><p class="text-[12.5px] text-mist/80">%s</p><p class="mt-1 font-display text-[17px] font-semibold text-ink">%s</p></div>'
    return ('    <div class="mt-6 grid gap-3 sm:grid-cols-3">' + cell % (a, b) + cell % (c, d) + cell % (e, f) + '</div>\n'
            '    <p class="mt-3 text-[13px] text-mist/80">%s <a href="%s" class="text-gold hover:text-gold-soft">%s</a></p>' % (g, u['pricing_href'], h))

ALL = PAGES + PAGES_EN + PAGES_EL
BY_SLUG = {p['slug']: p for p in ALL}
def render(p, related_pages):
    u = UI[p.get('lang', 'tr')]
    faq = p.get('faq', [])
    faq_html = ''.join('<details class="faq-i"><summary>%s</summary><p>%s</p></details>' % (esc(q), esc(a)) for q, a in faq)
    faq_section = ('<section class="mt-14" aria-labelledby="sss"><h2 id="sss" class="font-display text-[24px] font-semibold text-ink">%s</h2>'
                   '<div class="mt-5 grid gap-3">%s</div></section>' % (u['t_faq'], faq_html)) if faq else ''
    rel = ''.join('<li><a class="text-gold hover:text-gold-soft" href="/%s">%s</a></li>' % (r['slug'], esc(r['h1'])) for r in related_pages)
    related_section = ('<section class="mt-14" aria-labelledby="ilgili"><h2 id="ilgili" class="font-display text-[20px] font-semibold text-ink">%s</h2>'
                       '<ul class="mt-4 grid gap-2.5 text-[15px]">%s</ul></section>' % (u['t_rel'], rel)) if rel else ''
    url = SITE + '/' + p['slug']
    hl = ''
    group = [p['slug']] + (p.get('alts') or ([p['alt']] if p.get('alt') else []))
    group += [q['slug'] for q in ALL if p['slug'] in q.get('alts', []) and q['slug'] not in group]
    for q in ALL:
        if q['slug'] in group:
            group += [a for a in q.get('alts', []) if a not in group]
    if len(group) > 1:
        lang_of = lambda sl: (BY_SLUG.get(sl) or {'lang': 'en' if sl.startswith('en/') else 'tr'}).get('lang', 'tr')
        hl = '\n'.join('<link rel="alternate" hreflang="%s" href="__SITE__/%s">' % (u['lang'] if sl == p['slug'] else lang_of(sl), sl) for sl in group)
    home_url = SITE + u['home_href'].rstrip('/') + ('/' if u['home_href'] == '/' else '')
    hub_url = SITE + '/' + u['hub']
    crumb_items = [(u['t_home'], home_url)] + ([(u['t_guide'], hub_url)] if hub_url != home_url and p['slug'] != u['hub'] else [])
    crumb_items = [c for c in crumb_items if c[1] != url] + [(p['eyebrow'], url)]
    sep = ' <span aria-hidden="true">/</span> '
    crumbs = ''.join('<a href="%s" class="hover:text-ink">%s</a>%s' % (it[len(SITE):] or '/', esc(n), sep) for n, it in crumb_items[:-1])
    footer_links = ''.join('<a href="%s" class="hover:text-ink">%s</a>' % (h, esc(t)) for h, t in u['extra_links']) or '<a href="/%s" class="hover:text-ink">%s</a>' % (u['hub'], u['t_guide'])
    graph = [
        {'@type': 'Article', 'headline': p['h1'], 'description': p['description'], 'inLanguage': u['lang'], 'url': url, 'mainEntityOfPage': url,
         'author': {'@type': 'Organization', 'name': 'AXON Systems', 'url': SITE + '/'}, 'publisher': {'@type': 'Organization', 'name': 'AXON Systems', 'logo': {'@type': 'ImageObject', 'url': SITE + '/images/favicon.svg'}}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': it} for i, (n, it) in enumerate(crumb_items)]}]
    if faq:
        graph.append({'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]})
    if p.get('offers'):
        graph.append({'@type': 'SoftwareApplication', 'name': 'AXON PMS', 'applicationCategory': 'BusinessApplication', 'operatingSystem': 'Web',
                      'offers': [{'@type': 'Offer', 'name': n, 'price': pr, 'priceCurrency': 'USD'} for n, pr in (('AXON PMS', '79'), ('Suite', '129'), ('Enterprise', '350'))]})
    wa = urllib.parse.quote(u['wa'] % p['eyebrow'])
    out = tpl
    for k in ('home_href', 'demo_href', 'pms_href', 'lang', 'og_locale', 'hub', 't_nav', 't_home_label', 't_demo_short', 't_crumbs', 't_home', 't_guide', 't_aside_h', 't_aside_p', 't_quote', 't_demo', 't_wa', 't_privacy', 't_other_lang'):
        out = out.replace('{%s}' % k, u[k])
    out = (out.replace('{crumbs}', crumbs).replace('{footer_links}', footer_links).replace('{hreflang}', hl).replace('{price_box}', price_box(u)).replace('{title}', esc(p['title'])).replace('{description}', esc(p['description'])).replace('{slug}', p['slug'])
              .replace('{eyebrow}', esc(p['eyebrow'])).replace('{h1}', esc(p['h1'])).replace('{lead}', esc(p['lead']))
              .replace('{body}', p['body']).replace('{faq_section}', faq_section).replace('{related_section}', related_section)
              .replace('{wa}', wa).replace('{jsonld}', json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False).replace('</', '<\\/')))
    out = fill(out)
    assert '—' not in out and '__' not in out and '{' + 'body}' not in out, p['slug']
    assert not re.search(r'\{(t_|price_box|hreflang|lang|hub|crumbs|footer_links|home_href|demo_href|pms_href)', out), p['slug']
    path = os.path.join(OUT, p['slug'] + '.html')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w').write(out)

def related(p, pool):
    want = [BY_SLUG[s] for s in p.get('related', []) if s in BY_SLUG]
    rest = [r for r in pool if r is not p and r not in want]
    return (want + rest)[:4]
for p in PAGES:
    render(p, related(p, PAGES))
for p in PAGES_EN:
    render(p, related(p, PAGES_EN))
for p in PAGES_EL:
    render(p, related(p, PAGES_EL))

def hub(pages, **kw):
    body = kw.pop('intro') + '<ul>' + ''.join('<li><a href="/%s">%s</a><br>%s</li>' % (p['slug'], esc(p['h1']), esc(p['description'])) for p in pages) + '</ul>'
    render(dict(kw, body=body), [])
hub(PAGES, slug='rehber', alt='en/guides', title='Küçük Otel ve Pansiyon Yönetimi Rehberi | AXON PMS',
    description='Pansiyon ve butik otel işletmecileri için rehberler: PMS nedir, otel programı seçimi ve fiyatları, rezervasyon takibi, çift rezervasyonu önleme ve KBS misafir listesi.',
    eyebrow='Rehber', h1='Küçük otel ve pansiyon yönetimi rehberi',
    lead='Pansiyon ve butik otel işletmecileri için kısa, pratik rehberler. Her biri günlük işte karşılaşılan bir soruna odaklanır.',
    intro='<h2>Nereden başlamalı?</h2><p>Otel programı kullanmayı yeni düşünüyorsanız önce <a href="/pms-nedir">PMS nedir</a> rehberini okuyun. Excel ya da ücretsiz bir programla devam etmeyi düşünüyorsanız <a href="/ucretsiz-otel-programi">ücretsiz otel programı karşılaştırmasına</a>, bütçenizi planlıyorsanız <a href="/otel-programi-fiyatlari">otel programı fiyatları</a> rehberine bakın.</p><h2>Bütün rehberler</h2>')
hub(PAGES_EN, slug='en/guides', alt='rehber', lang='en', title='Guides for Small Hotels and Guesthouses | AXON PMS',
    description='Practical guides for small hotel, guesthouse and villa owners: what a PMS is, choosing hotel management software and preventing double bookings.',
    eyebrow='Guides', h1='Guides for small hotels and guesthouses',
    lead='Short, practical guides for owners of small hotels, guesthouses and villas. Each one deals with a problem you meet in daily operations.',
    intro='<p>New to hotel software? Start with <a href="/en/what-is-a-pms">what a PMS is</a>, then read how to <a href="/en/hotel-management-software">choose hotel management software for a small property</a>.</p><h2>All guides</h2>')

today = datetime.date.today().isoformat()
urls = ([('/', '1.0'), ('/rehber', '0.7'), ('/en/guides', '0.6')] + [('/' + p['slug'], '0.8') for p in PAGES]
        + [('/' + p['slug'], '0.7') for p in PAGES_EN] + [('/' + p['slug'], '0.7') for p in PAGES_EL] + [('/privacy', '0.3')])
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
sm += ''.join('  <url><loc>%s%s</loc><lastmod>%s</lastmod><priority>%s</priority></url>\n' % (SITE, u if u != '/' else '/', today, pr) for u, pr in urls)
sm += '</urlset>\n'
open(os.path.join(OUT, 'sitemap.xml'), 'w').write(sm)
print('ok css', ver, 'js', jsver)
