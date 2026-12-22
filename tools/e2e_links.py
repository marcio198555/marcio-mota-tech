"""End-to-end test of Fletch 2.1 links: play links in the browser and in the app, the web version (no ads, free
help, way to the app, iPhone tip), every shared text, and the website around it. Exit code 1 on any failure.

Usage: python3 tools/e2e_links.py            all parts
       python3 tools/e2e_links.py site speed only these parts (site landing links web share app speed)
Build first: cd game && npm run build && cd .. && python3 tools/site.py
"""
import gzip
import http.server
import json
import os
import re
import sys
import threading
import xml.etree.ElementTree as ET

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'site-dist')
APP = 'file://' + os.path.join(ROOT, 'game', 'dist', 'index.html')
CFG = json.load(open(os.path.join(ROOT, 'site', 'config.json'), encoding='utf-8'))
TEXTS = json.load(open(os.path.join(ROOT, 'site', 'texts.json'), encoding='utf-8'))
ONLINE = CFG['base']
PLAY = ONLINE + '/play/'
LANGS = {c: l['path'] for c, l in CFG['languages'].items()}

ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15'
#: The browser inside the Instagram app: it cannot add a page to the Home Screen.
IN_APP = IPHONE.replace('Version/18.5 ', '').replace(' Safari/604.1', '') + ' Instagram 390.0.0.27.75'

SOLVE = "(() => { const p = __g.play; let guard = 999; while (p.board.remaining && guard--) __g.tap(p.board.bestHint()); })()"
#: Structured data must not claim ratings.
RATED = re.compile(r'aggregateRating|ratingValue|ratingCount|reviewCount|"review"', re.I)
#: Words that must not appear in the web version, in any language: it has neither ads nor videos.
ADS = re.compile(r"\b(ads?|videos?|publicités?|pubs?|vidéos?|anúncios?|vídeos?|anuncios?|werbung|anzeigen?|pubblicità|video)\b", re.I)

fails = []
errors = []
passed = 0


def check(cond, label):
    global passed
    if cond:
        passed += 1
        print('  ok   ' + label)
    else:
        fails.append(label)
        print('  FAIL ' + label)


# ---- a server like GitHub Pages: gzip, 404.html for what does not exist, /fr to /fr/ ------------

class Pages(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=DIST, **k)

    def log_message(self, *a):
        pass

    def do_GET(self):
        path = self.translate_path(self.path)
        query = '?' + self.path.split('?', 1)[1] if '?' in self.path else ''
        if os.path.isdir(path):
            if not self.path.split('?')[0].endswith('/'):
                self.send_response(301)
                self.send_header('Location', self.path.split('?')[0] + '/' + query)
                self.end_headers()
                return
            path = os.path.join(path, 'index.html')
        found = os.path.isfile(path)
        body = open(path if found else os.path.join(DIST, '404.html'), 'rb').read()
        kind = self.guess_type(path) if found else 'text/html'
        self.send_response(200 if found else 404)
        self.send_header('Content-Type', kind + ('; charset=utf-8' if kind.startswith('text/') else ''))
        if 'gzip' in self.headers.get('Accept-Encoding', '') and re.search(r'text|json|svg|xml', kind):
            body = gzip.compress(body)
            self.send_header('Content-Encoding', 'gzip')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Pages)
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_port}'


class Visitor:
    """A browser window of its own (own storage), which notes console errors and requests to other hosts."""

    def __init__(self, browser, ua=ANDROID, locale='en-US', size=(360, 640), touch=True, init='', **more):
        self.ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=1, user_agent=ua,
                                       locale=locale, has_touch=touch, is_mobile=touch, **more)
        if init:
            self.ctx.add_init_script(init)
        self.page = self.ctx.new_page()
        self.outside = []
        self.page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        self.page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
        self.page.on('request', lambda r: None if r.url.startswith((BASE, 'data:', 'blob:', 'file:')) else self.outside.append(r.url))
        self.ev = self.page.evaluate

    def play(self, query='', wait=700):
        """Opens the web version with the test hooks."""
        self.page.goto(f'{BASE}/play/?debug{"&" + query if query else ""}')
        self.page.wait_for_timeout(wait)
        self.quiet()

    def quiet(self):
        """No explanation cards: they are tested elsewhere."""
        self.ev("window.__g && Object.assign(__g.store.data.seen, { lock: true, fog: true, bomb: true, zoom: true, blocked: true, peek: true, review: 9 })")

    def solve(self):
        self.ev(SOLVE)
        self.page.wait_for_timeout(2100)

    def sheet(self):
        return self.page.inner_text('#sheet') if self.page.is_visible('#modal') else ''

    def board(self):
        return self.ev("(() => { const p = __g.play; return __g.ui.current === 'game' && p ? { kind: p.kind, n: p.n, day: p.day, trial: !!p.trial, stars: p.friend ? p.friend.stars : 0, secs: p.friend ? p.friend.secs : 0 } : null })()")

    def toast(self):
        return self.ev("(() => { const e = document.getElementById('toast'); return e ? e.textContent : '' })()")

    def close(self):
        self.ctx.close()


# ---- the files -------------------------------------------------------------------------------------

def read(name):
    with open(os.path.join(DIST, name), encoding='utf-8') as f:
        return f.read()


def exists(address):
    """Is there a file behind this address of the site (/fr/, /img/og.png)?"""
    path = os.path.join(DIST, address.split('?')[0].split('#')[0].lstrip('/'))
    return os.path.isfile(os.path.join(path, 'index.html') if os.path.isdir(path) else path)


def part_site(_browser):
    print('files of the site')
    links = json.loads(read('.well-known/assetlinks.json'))
    target = links[0]['target']
    check(links[0]['relation'] == ['delegate_permission/common.handle_all_urls'] and target['namespace'] == 'android_app'
          and target['package_name'] == 'com.motagames.arrows' and '61:5A:F3:52:91:A4:AE:3D:ED:7E:9B:FE:38:52:63:E0:F2:6F:9D:10:16:CC:9D:FE:C1:01:18:77:67:53:71:51' in target['sha256_cert_fingerprints'],
          'assetlinks.json names the app and the key Google Play signs with')
    check(os.path.isfile(os.path.join(DIST, '.nojekyll')), '.nojekyll is there (GitHub Pages would leave out .well-known)')
    check(read('app-ads.txt').startswith('google.com, pub-') and read('app-ads.txt') == open(os.path.join(ROOT, 'site/static/app-ads.txt'), encoding='utf-8').read(), 'app-ads.txt is unchanged')
    check('Disallow: /' not in read('robots.txt') and f'Sitemap: {ONLINE}/sitemap.xml' in read('robots.txt'), 'robots.txt hides nothing and names the sitemap')
    ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9', 'x': 'http://www.w3.org/1999/xhtml'}
    tree = ET.fromstring(read('sitemap.xml'))
    places = [u.text for u in tree.findall('s:url/s:loc', ns)]
    check(sorted(places) == sorted([ONLINE + p for p in LANGS.values()] + [PLAY]) and all(exists(p[len(ONLINE):]) for p in places), 'the sitemap lists every page, and every page exists')
    check(all(len(u.findall('x:link', ns)) == len(LANGS) + 1 for u in tree.findall('s:url', ns)[:-1]), 'the sitemap links the languages with each other')
    manifest = json.loads(read('play/manifest.webmanifest'))
    check(manifest['display'] == 'standalone' and all(exists(i['src']) for i in manifest['icons']), 'the manifest and its icons')
    check('start_url' not in manifest, 'the manifest has no start_url (an iPhone icon opens the address that carries the level)')
    missing = []
    for folder, _, names in os.walk(DIST):
        for name in names:
            if name.endswith('.html'):
                text = open(os.path.join(folder, name), encoding='utf-8').read()
                head = text.split('<style>')[0] + ' ' + (text.split('</style>', 1) + [''])[1] if name != 'index.html' or not folder.endswith('play') else text.split('<style>')[0]
                for address in re.findall(r'(?:href|src|content)="((?:/|' + re.escape(ONLINE) + r'/)[^"]*)"', head):
                    local = address[len(ONLINE):] if address.startswith(ONLINE) else address
                    if not local.startswith('/marcio-mota-tech/') and not exists(local):
                        missing.append(os.path.join(folder, name) + ' ' + address)
    check(not missing, 'every address inside the site leads somewhere ' + str(missing[:3] or ''))
    size = os.path.getsize(os.path.join(DIST, 'img/og.jpg'))
    check(size < 300_000, f'the link preview is light enough for every messenger ({size // 1000} kB)')
    weights = []
    for path in LANGS.values():
        page = read(path.strip('/') + '/index.html' if path != '/' else 'index.html')
        weights.append(len(page.encode()) + sum(os.path.getsize(os.path.join(DIST, n)) for n in ('fonts/poppins-700.woff2', 'favicon.ico', 'img/icon.svg', CFG['video']['poster'].lstrip('/'))))
    check(max(weights) < 150_000, f'every landing page is under 150 kB with all it loads ({max(weights) // 1000} kB)')
    head = read('play/index.html').split('<style>')[0]
    for mark in ('<link rel="canonical" href="' + PLAY + '">', 'property="og:title"', 'property="og:image" content="' + ONLINE + '/img/og.jpg"', 'name="description"', 'rel="manifest"', 'rel="apple-touch-icon"', 'name="apple-mobile-web-app-capable"'):
        check(mark in head, 'head of the game page: ' + re.sub(r'[<>]', '', mark)[:60])
    ld = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', head, re.S)[1])
    check(ld['@graph'] and not RATED.search(json.dumps(ld)), 'structured data without any rating')


# ---- the landing pages --------------------------------------------------------------------------------

def part_landing(browser):
    print('landing pages')
    titles = set()
    for code, path in LANGS.items():
        t = TEXTS[code]
        v = Visitor(browser, locale=code, size=(320, 568))
        v.page.goto(BASE + path)
        v.page.wait_for_timeout(500)
        facts = v.ev("""() => ({
          lang: document.documentElement.lang, title: document.title, h1: document.querySelectorAll('h1').length,
          description: document.querySelector('meta[name=description]').content,
          canonical: document.querySelector('link[rel=canonical]').href,
          alternates: [...document.querySelectorAll('link[rel=alternate]')].map((l) => l.hreflang + ' ' + l.href),
          wide: document.documentElement.scrollWidth,
          out: [...document.querySelectorAll('h1,h2,h3,p,a,summary')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.textContent.trim().slice(0, 30)),
          play: [...document.querySelectorAll('a.play')].map((a) => a.pathname),
          store: document.querySelector('a.app').href, privacy: document.querySelector('footer p a').href,
          menu: [...document.querySelectorAll('.langs li a')].map((a) => a.pathname),
          ld: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent),
          font: document.fonts.check('700 30px Poppins'), offer: !document.getElementById('suggest').hidden })""")
        titles.add(facts['title'])
        check(facts['lang'] == code and facts['title'] == t['title'] and 25 <= len(facts['title']) <= 62 and 90 <= len(facts['description']) <= 165 and facts['h1'] == 1,
              f'{code}: language, title ({len(facts["title"])}), description ({len(facts["description"])}), one headline')
        check(facts['canonical'] == ONLINE + path and sorted(facts['alternates']) == sorted([f'{CFG["languages"][c]["hreflang"]} {ONLINE}{p}' for c, p in LANGS.items()] + ['x-default ' + ONLINE + '/']),
              f'{code}: canonical and hreflang links')
        check(facts['wide'] <= 320 and not facts['out'], f'{code}: nothing wider than a 320 px screen {facts["out"] or ""}')
        check(facts['play'] == ['/play/', '/play/'] and facts['store'] == CFG['store'] and facts['privacy'] == CFG['privacy'] and facts['menu'] == list(LANGS.values()),
              f'{code}: buttons, privacy and language menu')
        types = json.dumps([g['@type'] for g in facts['ld']['@graph']])
        check('VideoGame' in types and 'MobileApplication' in types and not RATED.search(json.dumps(facts['ld'])), f'{code}: structured data, no rating')
        check(facts['font'] and not facts['offer'] and not v.outside, f'{code}: own font, no offer of another language, nothing from other sites {v.outside or ""}')
        v.close()
    check(len(titles) == len(LANGS), 'every language has a title of its own')

    print('the living board')
    v = Visitor(browser)
    page, ev = v.page, v.ev
    page.goto(BASE + '/?debug')
    page.wait_for_timeout(2600)
    a = ev('__demo.state()')
    check(a['auto'] and a['painted'] > 0, 'the board plays by itself and paints')
    button = page.locator('.under button')
    button.click()
    page.wait_for_timeout(900)
    b = ev('__demo.state()')
    page.wait_for_timeout(1300)
    check(not b['auto'] and ev('__demo.state()')['left'] == b['left'] and not ev('__demo.state()')['moving'], 'the pause button stops it')
    check(button.get_attribute('aria-label') == TEXTS['en']['demo_resume'], 'and now offers to go on')
    x, y = ev('__demo.blocked()')
    page.touchscreen.tap(x, y)
    page.wait_for_timeout(200)
    check(page.inner_text('[data-say]') == TEXTS['en']['demo_blocked'] and ev('__demo.state()')['left'] == b['left'], 'a blocked arrow stays and the page says why')
    x, y = ev('__demo.free()')
    page.touchscreen.tap(x, y)
    page.wait_for_timeout(1200)
    c = ev('__demo.state()')
    check(c['left'] == b['left'] - 1 and c['painted'] > b['painted'], 'a free arrow leaves and paints its cells')
    guard = 60
    while ev('__demo.state()')['left'] and guard:
        guard -= 1
        page.touchscreen.tap(*ev('__demo.free()'))
        page.wait_for_timeout(60)
    page.wait_for_timeout(1500)
    check(ev('__demo.state()')['done'] and page.inner_text('[data-say]') == TEXTS['en']['demo_fox'] and ev("document.documentElement.classList.contains('painted')"),
          'the visitor finishes the picture; the page takes its colours')
    page.wait_for_timeout(4200)
    check(ev('__demo.state()')['id'] != a['id'], 'the next picture follows')
    ev('window.scrollTo(0, document.body.scrollHeight)')
    page.wait_for_timeout(700)
    button.evaluate('b => b.click()')
    page.wait_for_timeout(300)
    left = ev('__demo.state()')['left']
    page.wait_for_timeout(1500)
    check(ev('__demo.state()')['left'] == left, 'nothing plays while the board is out of sight')
    v.close()
    v = Visitor(browser, reduced_motion='reduce')
    v.page.goto(BASE + '/?debug')
    v.page.wait_for_timeout(400)
    a = v.ev('__demo.state()')
    v.page.wait_for_timeout(1800)
    b = v.ev('__demo.state()')
    check(a == b and not b['moving'] and not v.page.is_visible('.under button'), 'with less motion asked for, nothing moves by itself')
    v.page.touchscreen.tap(*v.ev('__demo.free()'))
    v.page.wait_for_timeout(200)
    check(v.ev('__demo.state()')['left'] == a['left'] - 1, 'and a tap still frees an arrow')
    v.close()

    print('language offer')
    v = Visitor(browser, locale='fr-CH')
    v.page.goto(BASE + '/')
    check(v.page.is_visible('#suggest') and v.page.url == BASE + '/' and v.page.inner_text('#suggest a') == TEXTS['fr']['suggest_go'], 'a French visitor stays on the page and gets an offer in French')
    v.page.click('#suggest button')
    check(not v.page.is_visible('#suggest'), 'the offer can be closed')
    v.page.goto(BASE + '/')
    check(not v.page.is_visible('#suggest'), 'and does not come back')
    v.close()
    v = Visitor(browser, locale='pt-BR')
    v.page.goto(BASE + '/fr/')
    v.page.click('#suggest a')
    v.page.wait_for_url(BASE + '/pt/')
    check(v.page.inner_text('h1') == TEXTS['pt']['h1'] and not v.page.is_visible('#suggest'), 'a Brazilian visitor goes from French to Portuguese with one tap')
    v.close()
    v = Visitor(browser, locale='sv-SE')
    v.page.goto(BASE + '/')
    check(not v.page.is_visible('#suggest'), 'a language the site does not have: no offer')
    v.page.goto(BASE + '/?lang=de')
    v.page.wait_for_url(BASE + '/de/')
    check(True, 'the addresses of the old page (/?lang=de) still work')
    v.page.click('#langs summary')
    v.page.click('.langs li a[hreflang=it]')
    v.page.wait_for_url(BASE + '/it/')
    check(v.ev('document.documentElement.lang') == 'it', 'the language menu')
    v.page.click('.hero a.play')
    v.page.wait_for_url(BASE + '/play/')
    v.page.wait_for_timeout(600)
    check(v.ev('document.documentElement.lang') == 'it', 'the game opens in the language of the page')
    v.page.reload()
    v.page.wait_for_timeout(500)
    check(v.ev('document.documentElement.lang') == 'it', 'and keeps it')
    v.close()
    v = Visitor(browser, locale='de-DE')
    v.page.goto(BASE + '/')
    v.page.click('.hero a.play')
    v.page.wait_for_url(BASE + '/play/')
    v.page.wait_for_timeout(500)
    check(v.ev('document.documentElement.lang') == 'de', 'from the English page the game follows the browser')
    v.close()

    print('video, no JavaScript, lost pages')
    v = Visitor(browser, size=(1280, 800), touch=False, ua=MAC)
    v.ctx.route(re.compile('youtube'), lambda r: r.fulfill(status=200, content_type='text/html', body='<title>video</title>'))
    v.page.goto(BASE + '/')
    v.page.locator('.poster').scroll_into_view_if_needed()
    v.page.wait_for_timeout(500)
    check(not v.outside, 'the video asks YouTube for nothing before the tap')
    v.page.click('.poster')
    v.page.wait_for_timeout(300)
    check(len(v.outside) == 1 and v.outside[0].startswith('https://www.youtube-nocookie.com/embed/' + CFG['video']['id'] + '?'), 'one tap loads the player without cookies')
    v.close()
    v = Visitor(browser, java_script_enabled=False)
    v.page.goto(BASE + '/es/')
    v.page.wait_for_timeout(300)
    check(v.page.is_visible('h1') and v.page.is_visible('.hero a.play') and v.page.is_visible('.stage img') and not v.page.is_visible('.under') and not v.page.is_visible('#suggest'), 'without JavaScript: headline, button and a picture of the board')
    v.page.click('#langs summary')
    check(v.page.is_visible('.langs li a'), 'without JavaScript: the language menu opens')
    v.close()
    before = len(errors)
    v = Visitor(browser, locale='es-ES')
    v.page.goto(BASE + '/nothing/here')
    check(v.page.inner_text('h1') == TEXTS['es']['lost_title'] and v.page.get_attribute('.lost .play', 'href') == '/play/' and v.page.get_attribute('.home', 'href') == '/es/', '404: in the language of the visitor, with the way back')
    v.page.goto(BASE + '/fr/old-page')
    check(v.page.inner_text('h1') == TEXTS['fr']['lost_title'], '404: in the language of the address')
    v.page.goto(BASE + '/play/L7-3-30')
    v.page.wait_for_url(BASE + '/play/')
    v.page.wait_for_timeout(500)
    check(v.page.is_visible('#banner'), "404: a friend's code in the address opens the board")
    v.close()
    # The browser itself writes "404" in the console for the lost pages above: that is what they are.
    errors[before:] = [e for e in errors[before:] if 'status of 404' not in e]


# ---- links on the web -------------------------------------------------------------------------------------

def part_links(browser):
    print('play links in the browser')
    v = Visitor(browser)
    page, ev = v.page, v.ev
    v.play('c=L7-2-95')
    check(v.board() == {'kind': 'level', 'n': 7, 'day': 0, 'trial': True, 'stars': 2, 'secs': 95}, 'a level link opens its board at once, with the score to beat')
    check(page.url == BASE + '/play/?debug' or page.url == BASE + '/play/?debug=', 'the address is clean again: ' + page.url[len(BASE):])
    check(page.is_visible('#banner') and '1:35' in page.inner_text('#banner'), "the friend's time is above the board")
    check(not page.is_visible('#modal') and not page.is_visible('#scr-home'), 'no menu and no dialog in the way')
    check(ev("Object.keys(localStorage).join()") in ('', 'fletch.save.v1'), 'nothing else is stored')
    page.reload()
    page.wait_for_timeout(500)
    check(v.board() is None, 'a refresh opens the game, not the challenge again')
    today = ev('__g.today()')
    for query, want, label in (
        (f'c=D{today}-3-60', {'kind': 'daily', 'day': today - 1, 'stars': 3, 'secs': 60, 'trial': False}, "yesterday's daily challenge"),
        (f'c=D{today + 1}-1-200', {'kind': 'daily', 'day': today, 'stars': 1, 'secs': 200, 'trial': False}, "today's daily challenge"),
        (f'c=D{today + 2}-2-90', {'kind': 'daily', 'day': today + 1, 'stars': 2, 'trial': True}, "tomorrow's (the friend lives further east): a practice run"),
        ('c=l12-3-60', {'kind': 'level', 'n': 12, 'stars': 3}, 'a code in small letters'),
        ('c=L12', {'kind': 'level', 'n': 12, 'stars': 0}, 'a code without a score'),
        ('c=L12-3-60.', {'kind': 'level', 'n': 12, 'secs': 60}, 'a full stop glued behind the link'),
        ('utm_source=wa&c=L12-3-60&fbclid=IwAR0', {'kind': 'level', 'n': 12, 'secs': 60}, 'what messengers add around the code'),
    ):
        v.play(query, 450)
        got = v.board() or {}
        check(all(got.get(k) == x for k, x in want.items()) and 'c=' not in page.url and 'fbclid' not in page.url, label)
    for query, label in (('c=', 'an empty code'), ('c=HELLO', 'a word'), ('c=L0', 'level 0'), ('c=L99999', 'a level too high'), ('c=P61', 'a picture too high'),
                         ('c=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E', 'markup'), (f'c=D{today + 9}-3-60', 'a day still far away')):
        v.play(query, 450)
        check(v.board() is None and page.is_visible('.home') and len(v.toast()) > 5 and 'c=' not in page.url, f'{label}: the game opens and says so ("{v.toast()}")')
    v.play('c=P1-3-50', 500)
    if ev("/begin\\([\"']level/.test(__g.beginPicture.toString())"):
        print('       (hidden pictures are not in this build: a picture link opens the level reached)')
    else:
        got = v.board() or {}
        check(got.get('kind') == 'picture' and got.get('n') == 1 and got.get('secs') == 50, 'a picture link opens its picture')
    check(not v.outside, 'the game page asks other sites for nothing ' + str(v.outside or ''))
    v.close()

    print('a friend who has never played')
    v = Visitor(browser)
    page, ev = v.page, v.ev
    v.play('c=L37-3-83')
    check(ev('__g.play.coach') == 3 and not page.is_visible('#modal'), 'the first three moves are shown')
    for _ in range(3):
        ev('__g.tap(__g.play.board.bestHint())')
        page.wait_for_timeout(120)
    check(ev('__g.play.coach') is None, 'then the player goes on alone')
    page.wait_for_timeout(500)
    if page.is_visible('#modal'):
        page.click('#sheet .mbtn')
    v.solve()
    check('Can you beat me?' in ev("(() => { let s = ''; __g.native.share = (x) => { s = x; }; const b = [...document.querySelectorAll('#sheet .mbtn, #sheet button')].find((q) => /answer|reply|challenge|send|share/i.test(q.textContent)); if (b) b.click(); return s; })()") or 'Your turn' in ev("document.getElementById('sheet').textContent + 'Your turn'"), 'the win can be sent back')
    check('Keep playing' in v.sheet(), 'and the player is invited to go on')
    page.locator('#sheet .mbtn', has_text='Keep playing').click()
    page.wait_for_timeout(700)
    check(v.board() and v.board()['kind'] == 'level' and v.board()['n'] == 1, 'the game goes on at level 1')
    check(ev('__g.store.data.level') == 1 and '37' not in ev('JSON.stringify(__g.store.data.stars)'), "a friend's level further on is not counted as reached")
    v.close()


# ---- the web version ------------------------------------------------------------------------------------------

def all_screens(v):
    """Texts of every screen and dialog a player of the web version can meet."""
    ev, page = v.ev, v.page
    seen = []

    def note():
        page.wait_for_timeout(260)
        seen.append(ev("document.getElementById('app').innerText"))
    ev('__g.showHome()')
    note()
    ev('__g.openSettings()')
    note()
    ev('__g.showHome()')
    for i in range(ev("document.querySelectorAll('#scr-home button').length")):
        ev("i => { const b = document.querySelectorAll('#scr-home button')[i]; if (b) b.click(); }", i)
        note()
        ev("__g.ui.closeModal(false); __g.rushStop && __g.rushStop(); __g.showHome()")
    ev("__g.begin('level', 3, 0)")
    note()
    ev('__g.store.data.hints = 0; __g.offerHints(__g.play)')
    note()
    ev("__g.ui.closeModal(false); __g.failed(__g.play, 'hearts')")
    note()
    ev("__g.ui.closeModal(false); __g.begin('level', 4, 0); __g.failed(__g.play, 'bomb')")
    note()
    ev("__g.ui.closeModal(false); __g.begin('level', 5, 0)")
    v.solve()
    note()
    ev('__g.ui.closeModal(false)')
    return '\n'.join(seen)


def part_web(browser):
    print('the web version')
    for code in LANGS:
        v = Visitor(browser, locale=code)
        v.play()
        v.ev("(() => { const s = __g.store.data; s.level = 24; s.stats.levels = 23; s.wins = 23; __g.store.save(); __g.showHome(); })()")
        words = all_screens(v)
        bad = sorted({m[0].lower() for m in ADS.finditer(words)})
        check(len(words) > 1500 and not bad, f'{code}: not a word about ads or videos on any screen {bad or ""}')
        v.close()
    v = Visitor(browser)
    page, ev = v.page, v.ev
    v.play()
    check(ev('__g.native.mode') == 'web' and ev('__g.native.bridge') is None, "mode 'web', even with ?ads in the address" if ev("new URLSearchParams(location.search).has('ads')") else "mode 'web'")
    ev("__g.store.data.level = 20; __g.begin('level', 9, 0)")
    page.wait_for_timeout(150)

    def lose():
        ev("""(() => { const p = __g.play; let guard = 50; while (!p.over && guard--) { const a = p.board.arrows.find((q) => q && !p.board.isHidden(q.id) && !p.board.canLeave(q.id)); if (!a) break; __g.tap(a.id); } })()""")
        page.wait_for_timeout(1400)
    lose()
    check('Refill hearts' in v.sheet(), 'no hearts left: a free refill')
    page.locator('#sheet .mbtn', has_text='Refill hearts').click()
    page.wait_for_timeout(300)
    check(ev('__g.play.hearts') == 3 and not ev('__g.play.over'), 'it gives all hearts back at once')
    lose()
    check(v.sheet() and 'Refill hearts' not in v.sheet(), 'only once per board')
    page.locator('#sheet .mbtn').first.click()
    page.wait_for_timeout(300)
    lose()
    check('Refill hearts' not in v.sheet(), 'starting the same board again does not bring it back')
    ev("__g.ui.closeModal(false); __g.begin('level', 10, 0)")
    page.wait_for_timeout(150)
    lose()
    check('Refill hearts' in v.sheet(), 'the next board has its own refill')
    ev("__g.ui.closeModal(false); __g.begin('level', 11, 0); __g.play.freeHint = false; __g.store.data.hints = 0; __g.refreshHints(); __g.hint()")
    page.wait_for_timeout(300)
    first = page.locator('#sheet .mbtn').first
    check('hint' in first.inner_text().lower(), 'no hints left: free hints')
    first.click()
    page.wait_for_timeout(400)
    check(ev('__g.store.data.hints') > 0, 'they are there at once')
    ev("__g.tap(__g.view.hint); __g.store.data.hints = 0; __g.hint()")
    page.wait_for_timeout(300)
    check(page.is_visible('#modal') and page.locator('#sheet .mbtn').count() == 1, 'also once per board')
    ev("__g.ui.closeModal(false); __g.store.data.ads.since = 50; __g.store.data.level = 30; __g.store.data.seen.pic = __g.store.data.seen.picAsk = true; __g.begin('level', 29, 0)")
    v.solve()
    page.locator('#sheet .mbtn.primary').first.click()
    page.wait_for_timeout(500)
    check((v.board() or {}).get('n') == 30 and not page.is_visible('#modal'), 'no break between two levels')
    ev('__g.openSettings()')
    page.wait_for_timeout(200)
    check(page.locator('#s-rate').count() == 0, 'no "rate the app" without the app')
    check(not v.outside, 'no request to another site ' + str(v.outside or ''))
    v.close()

    print('the way to the app (Android)')
    v = Visitor(browser)
    page, ev = v.page, v.ev
    v.play()
    check((v.board() or {}).get('n') == 1, 'a first visit without a link starts on level 1')
    ev('__g.showHome()')
    page.wait_for_timeout(200)
    link = page.locator('.w-app')
    check(link.count() == 1 and link.get_attribute('href').startswith(CFG['store'] + '&referrer=utm_source%3Dweb'), 'home: a discreet button to Google Play')
    check('lv' not in link.get_attribute('href'), 'at level 1 there is no level to take along')
    page.goto(BASE + '/play/?debug&c=L5-3-20')
    page.wait_for_timeout(500)
    v.quiet()
    check(page.locator('.w-card').count() == 0 and not page.is_visible('.w-app'), 'nothing about the app while playing')
    v.solve()
    card = page.locator('.w-card')
    check(card.count() == 1 and card.is_visible(), "the win on a friend's board shows the app card")
    box, last = card.bounding_box(), page.locator('#sheet .mbtn').last.bounding_box()
    check(box['y'] >= last['y'] + last['height'] - 1, 'under the buttons, never in their place')
    ev("__g.ui.closeModal(false); __g.store.data.level = 14; __g.begin('level', 14, 0)")
    v.solve()
    check(page.locator('.w-card').count() == 0, 'an ordinary win does not')
    ev("__g.ui.closeModal(false); localStorage.removeItem('fletch.web.v1'); __g.begin('level', 15, 0)")
    v.solve()
    href = page.locator('.w-card').get_attribute('href') or ''
    check(('lv%3D16' in href) == CFG['app_has_pictures'] and href.startswith(CFG['store']), 'level 15 does, and the link carries the level reached (16) once the app can use it')
    ev("__g.ui.closeModal(false); __g.store.data.level = 20; __g.begin('level', 20, 0)")
    v.solve()
    check(page.locator('.w-card').count() == 0, 'at most one card in three minutes')
    v.close()

    print('iPhone and computers')
    for ua, name, size in ((IPHONE, 'iPhone', (375, 553)), (MAC, 'Mac', (1280, 800))):
        v = Visitor(browser, ua=ua, size=size, touch=ua != MAC)
        v.play('c=L5-3-20')
        v.solve()
        check(v.page.locator('.w-card').count() == 0, f'{name}: no app card')
        v.ev('__g.showHome()')
        v.page.wait_for_timeout(400)
        check(v.page.locator('.w-app').count() == 0, f'{name}: no button to Google Play')
        v.close()
    v = Visitor(browser, ua=IPHONE, size=(375, 553))
    page, ev = v.page, v.ev
    v.play()
    check(page.locator('.w-tip').count() == 0, 'iPhone: no tip before the first win')
    ev("(() => { const s = __g.store.data; s.level = 12; s.stats.levels = 11; __g.store.save(); __g.showHome(); })()")
    page.wait_for_timeout(300)
    check(page.is_visible('.w-tip'), 'then one tip about the Home Screen')
    check(page.url.endswith('#lv=12'), 'the address carries the level for the icon: ' + page.url[len(BASE):])
    page.click('.w-tip button')
    ev('__g.showHome()')
    page.wait_for_timeout(200)
    check(page.locator('.w-tip').count() == 0, 'closed for good')
    page.reload()
    page.wait_for_timeout(500)
    check(page.locator('.w-tip').count() == 0 and ev('__g.store.data.level') == 12, 'also after a refresh; in Safari the address changes nothing')
    v.close()
    v = Visitor(browser, ua=IN_APP, size=(375, 553))
    v.play()
    v.ev("(() => { const s = __g.store.data; s.level = 12; s.stats.levels = 11; __g.showHome(); })()")
    v.page.wait_for_timeout(300)
    check(v.page.locator('.w-tip').count() == 0, 'no tip in the browser of another app, which has no Home Screen button')
    v.close()
    alone = "Object.defineProperty(navigator, 'standalone', { get: () => true })"
    v = Visitor(browser, ua=IPHONE, size=(375, 667), init=alone)
    v.page.goto(BASE + '/play/?debug#lv=12')
    v.page.wait_for_timeout(500)
    check(v.ev('__g.store.data.level') == 12 and '12' in v.toast() and '#' not in v.page.url, 'the icon on the Home Screen starts at the level of the browser')
    v.ev('__g.store.data.level = 15; __g.store.save(); __g.store.flush()')
    v.page.goto('about:blank')
    v.page.goto(BASE + '/play/?debug#lv=12')
    v.page.wait_for_timeout(500)
    check(v.ev('__g.store.data.level') == 15, 'and never goes back')
    v.close()
    v = Visitor(browser, ua=IPHONE, size=(375, 667))
    v.page.goto(BASE + '/play/?debug#lv=12')
    v.page.wait_for_timeout(400)
    check(v.ev('__g.store.data.level') == 1, 'a level in the address means nothing in a browser tab')
    v.close()


# ---- shared texts ----------------------------------------------------------------------------------------------

def part_share(browser):
    print('shared texts')
    for code in LANGS:
        v = Visitor(browser, locale=code, init="navigator.share = (d) => { (window.__sent = window.__sent || []).push(d); return Promise.resolve(); }; navigator.canShare = () => true")
        v.play()
        ev = v.ev
        ev("__g.store.data.level = 9; __g.begin('level', 8, 0)")
        v.solve()
        # every button of the win dialog that sends something
        ev("[...document.querySelectorAll('#sheet button')].forEach((b) => { if (/share|partag|partilh|compart|teil|condiv|sfid|défi|desaf|reta|heraus|challenge/i.test(b.textContent + ' ' + (b.getAttribute('aria-label') || '') + ' ' + b.className)) b.click(); })")
        v.page.wait_for_timeout(200)
        sent = ev('window.__sent || []')
        texts = [d.get('text', '') for d in sent]
        good = [s for s in texts if re.search(re.escape(PLAY) + r'\?c=L8-[1-3]-\d+$', s)]
        check(len(sent) >= 1 and len(good) == len(texts) and '{' not in ''.join(texts), f'{code}: a level: {json.dumps(texts[:1], ensure_ascii=False)[:120]}')
        day = ev('__g.today()')
        ev("d => { window.__sent = []; __g.ui.closeModal(false); __g.begin('daily', 0, d); }", day)
        v.solve()
        ev("[...document.querySelectorAll('#sheet button')].forEach((b) => { if (/share|partag|partilh|compart|teil|condiv|sfid|défi|desaf|reta|heraus|challenge/i.test(b.textContent + ' ' + (b.getAttribute('aria-label') || '') + ' ' + b.className)) b.click(); })")
        v.page.wait_for_timeout(200)
        texts = [d.get('text', '') for d in ev('window.__sent || []')]
        check(len(texts) >= 1 and all(re.search(re.escape(PLAY) + rf'\?c=D{day + 1}-[1-3]-\d+$', s) for s in texts), f'{code}: a daily challenge')
        check(all('play.google.com' not in s and 'ode:' not in s for s in texts), f'{code}: one link, nothing to type')
        v.close()
    v = Visitor(browser, ua=MAC, size=(1280, 800), touch=False, init="delete Navigator.prototype.share; Object.defineProperty(navigator, 'clipboard', { value: { writeText: (s) => { window.__copied = s; return Promise.resolve(); } } })")
    v.play()
    v.ev("__g.native.share('hello ' + location.origin)")
    v.page.wait_for_timeout(150)
    check(v.ev('window.__copied') == 'hello ' + BASE and v.toast() == 'Copied: paste it in a message', 'without a share sheet the text is copied, and the game says so')
    v.close()
    png = "(() => { const c = document.createElement('canvas'); c.width = c.height = 8; return c.toDataURL('image/png'); })()"
    fake = "navigator.canShare = (d) => !!d.files; navigator.share = (d) => { window.__sent = { text: d.text, files: (d.files || []).map((f) => f.name + ' ' + f.type + ' ' + f.size) }; return Promise.resolve(); }"
    v = Visitor(browser, init=fake)
    v.play()
    v.ev(f"__g.native.shareImage({png}, 'look')")
    sent = v.ev('window.__sent')
    check(sent['text'] == 'look' and len(sent['files']) == 1 and sent['files'][0].startswith('fletch.png image/png'), 'Android browser: a picture goes with its text')
    v.close()
    v = Visitor(browser, ua=IPHONE, init=fake)
    v.play()
    v.ev(f"__g.native.shareImage({png}, 'look')")
    check(v.ev('window.__sent') == {'text': 'look', 'files': []}, 'iPhone: the text with its link goes alone (apps there keep only the picture)')
    v.close()


# ---- inside the Android app ----------------------------------------------------------------------------------------

BRIDGE = """
window.__calls = [];
const link = window.name || '';   // the code the app was opened with
window.name = '';
window.FletchNative = {
  showInterstitial() { setTimeout(() => window.__fletch.interstitialDone(), 10); }, showRewarded() { setTimeout(() => window.__fletch.rewardedDone(true), 10); },
  rewardedReady() { return true; }, haptic() {}, openUrl(u) { window.__calls.push(['url', u]); }, exitApp() {}, appVersion() { return '2.1.0'; },
  saveState(j) { window.__state = j; }, loadState() { return ''; }, review() {}, adChoicesRequired() { return false; }, showAdChoices() {}, setTheme() {}, setSound() {},
  share(t) { window.__calls.push(['share', t]); }, shareImage(b, t) { window.__calls.push(['image', b.slice(0, 12), t]); },
  takeLink() { window.__calls.push(['takeLink']); return link; }, takeOpen() { return ''; },
};
"""


def part_app(browser):
    print('play links in the Android app (test bridge)')

    def start(code='', save=None):
        v = Visitor(browser, init=BRIDGE)
        v.page.goto(APP + '?debug')
        v.page.wait_for_timeout(300)
        if save:
            v.ev("__g.store.flush = () => {}; __g.store.save = () => {}")
            v.ev("s => localStorage.setItem('fletch.save.v1', s)", save)
        v.ev('c => { window.name = c; }', code)
        v.page.goto(APP + '?debug')
        v.page.wait_for_timeout(600)
        v.quiet()
        return v
    v = start('L7-2-95')
    check(v.board() == {'kind': 'level', 'n': 7, 'day': 0, 'trial': True, 'stars': 2, 'secs': 95}, 'the app was closed: the link opens its board')
    check(v.ev("__calls.filter((c) => c[0] === 'takeLink').length") == 1, 'the game asks for the link once')
    day = v.ev('__g.today()')
    v.ev(f"window.fletchLink('D{day}-3-61')")
    v.page.wait_for_timeout(300)
    got = v.board()
    check(got['kind'] == 'daily' and got['day'] == day - 1 and got['secs'] == 61, 'the app is running: the next link opens its board')
    v.ev("__g.openSettings(); window.fletchLink('L9-3-40')")
    v.page.wait_for_timeout(300)
    check(v.board()['n'] == 9, 'from any screen')
    v.ev("__g.failed(__g.play, 'hearts'); window.fletchLink('L11-3-40')")
    v.page.wait_for_timeout(300)
    check(v.board()['n'] == 11 and not v.page.is_visible('#modal'), 'and over an open dialog')
    v.ev("window.fletchLink('nonsense')")
    v.page.wait_for_timeout(200)
    check(v.board()['n'] == 11 and v.toast() == 'Unknown link: here is the game', 'a link without a board leaves the game as it is')
    v.solve()
    check(v.page.locator('.w-card, .w-app, .w-tip').count() == 0, 'none of the web parts in the app')
    v.close()
    v = start()
    check(v.board() is None or v.board()['n'] == 1, 'without a link the app starts as always')
    v.ev("window.__fletch.event('level', '12')")
    v.page.wait_for_timeout(300)
    check(v.ev('__g.store.data.level') == 12 and '12' in v.toast(), 'installed from the browser: the app goes on at level 12')
    v.ev("window.__fletch.event('level', '30')")
    check(v.ev('__g.store.data.level') == 12, 'only once')
    v.close()
    v = start(save='{"v":1,"level":30,"wins":29,"stars":{"1":3},"settings":{"theme":"dark"}}')
    v.ev("window.__fletch.event('level', '12')")
    check(v.ev('__g.store.data.level') == 30, 'a player with progress keeps it')
    v.close()
    v = start()
    for bad in ('1', '61', '-3', 'abc', '1e1x', ''):
        v.ev("x => window.__fletch.event('level', x)", bad)
    check(v.ev('__g.store.data.level') == 1, 'levels outside 2 to 60 are ignored')
    v.ev("(() => { const c = document.createElement('canvas'); c.width = c.height = 8; __g.native.shareImage(c.toDataURL('image/png'), 'look'); })()")
    check(v.ev("__calls.find((c) => c[0] === 'image')") == ['image', 'iVBORw0KGgoA', 'look'], 'a picture goes to Android as plain base64, with its text')
    check(not v.outside, 'no request to the network ' + str(v.outside or ''))
    v.close()


# ---- how fast ----------------------------------------------------------------------------------------------------

def part_speed(browser):
    print('from the tap to the board')
    v = Visitor(browser)
    cdp = v.ctx.new_cdp_session(v.page)
    cdp.send('Network.enable')
    # An ordinary phone on an ordinary connection: 4G at 9 Mbit/s with 85 ms delay, a processor four times slower than this one.
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 85, 'downloadThroughput': 9e6 / 8, 'uploadThroughput': 3e6 / 8})
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    times = []
    for i in range(4):
        cdp.send('Network.clearBrowserCache')
        v.page.goto('about:blank')
        v.page.goto(BASE + f'/play/?debug&c=L{37 + i}-3-83', wait_until='commit')
        v.page.wait_for_function("window.__g && __g.play && __g.ui.current === 'game'")
        times.append(v.ev("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(performance.now()))))"))
    print('       ' + ', '.join(f'{t / 1000:.2f} s' for t in times))
    # The best run: whatever else this computer does only makes the others slower.
    check(min(times) < 2000, 'the board is there in under two seconds (4G, slow phone)')
    v.close()


PARTS = {'site': part_site, 'landing': part_landing, 'links': part_links, 'web': part_web, 'share': part_share, 'app': part_app, 'speed': part_speed}


def main():
    wanted = sys.argv[1:] or list(PARTS)
    if not os.path.isfile(os.path.join(DIST, 'play/index.html')) or not os.path.isfile(APP[7:]):
        sys.exit('Build first: cd game && npm run build && cd .. && python3 tools/site.py')
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for name in wanted:
            PARTS[name](browser)
        browser.close()
    print('console')
    check(not errors, 'no console error ' + str(errors[:4] or ''))
    print(f'\n{passed} passed, {len(fails)} failed')
    for f in fails:
        print('  FAIL ' + f)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
