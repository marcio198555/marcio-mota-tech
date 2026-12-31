"""End-to-end test of the musical cards (3.0): the pages that messengers see, the way of a card from the link to the end,
the page where one is made, small and wide screens, right-to-left, Japanese, calm, and what a card downloads before its
board can be played. Exit code 1 on any failure.

Usage: python3 tools/e2e_cards.py                 all parts
       python3 tools/e2e_cards.py site friend     only these (site friend toys sender look speed)
       python3 tools/e2e_cards.py sheet out.jpg   contact sheet of every screen
Build first: python3 tools/site.py
"""
import gzip
import http.server
import json
import os
import re
import subprocess
import sys
import threading
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'site-dist')
GAME = os.path.join(ROOT, 'game')
CFG = json.load(open(os.path.join(ROOT, 'site', 'config.json'), encoding='utf-8'))
BASE = CFG['base']
TEXTS = json.load(open(os.path.join(ROOT, 'site', 'cards.json'), encoding='utf-8'))
OCCASIONS = ('birthday', 'newyear', 'thinking', 'thanks', 'luck')
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
#: The browser inside Instagram: no share sheet, no clipboard.
IN_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 390.0.0.27.75'
SHARE = "window.__sent = []; navigator.share = (d) => { window.__sent.push(d.text); return Promise.resolve(); };"
#: Every arrow in an order that works; `left`: how many stay.
SOLVE = """async (left) => { const c = __g.cards, r = c.run; let guard = 90; while (r && r.board.remaining > left && guard--) { c.tap(r.board.bestHint(), -1); await new Promise((f) => setTimeout(f, 25)); } return r ? r.board.remaining : -1; }"""
#: What sticks out of the page, overlaps a button or is cut off.
OUTSIDE = """() => { const W = innerWidth, H = innerHeight, bad = [];
  for (const e of document.querySelectorAll('#scr-card button, #scr-card a, #scr-card input, #scr-card h1, #scr-card h2, #scr-card p, #scr-card b, #scr-card span, .c-name, .c-tag')) {
    const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || s.visibility === 'hidden' || !e.offsetParent) continue;
    const what = (e.id || e.className || e.tagName) + ' ' + (e.textContent || '').trim().slice(0, 14);
    if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) bad.push('outside: ' + what + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    if (!/^c-(name|say)$/.test(e.className) && e.scrollWidth > e.clientWidth + 1 && s.display !== 'inline' && e.tagName !== 'INPUT') bad.push('too wide: ' + what);
    if (/BUTTON|INPUT/.test(e.tagName) && Math.min(r.width, r.height) < 36) bad.push('small: ' + what + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }
  const boxes = [...document.querySelectorAll('.c-name, .c-say, .c-end footer, .c-toy')].map((e) => [e.className || e.tagName, e.getBoundingClientRect()]);
  for (const [a, p] of boxes) for (const [b, q] of boxes) if (a < b && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) bad.push(a + ' over ' + b);
  return bad; }"""

fails = []
passed = 0


def check(ok, msg, extra=''):
    global passed
    if ok:
        passed += 1
    else:
        fails.append(msg)
        print('FAIL', msg, str(extra)[:300], flush=True)


class Server(http.server.SimpleHTTPRequestHandler):
    """Serves site-dist like GitHub Pages does: texts packed."""
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def do_GET(self):
        path = self.translate_path(self.path.split('?')[0])
        if os.path.isdir(path):
            path = os.path.join(path, 'index.html')
        if not os.path.isfile(path):
            return self.send_error(404)
        body = open(path, 'rb').read()
        self.send_response(200)
        self.send_header('Content-Type', self.guess_type(path))
        if path.endswith(('.html', '.svg', '.json', '.webmanifest')):
            body = gzip.compress(body, 6)
            self.send_header('Content-Encoding', 'gzip')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass


def codes(cards):
    """The codes of these cards, made by the game's own module."""
    js = f"import {{encodeCard}} from '{GAME}/src/cards'; console.log(JSON.stringify({json.dumps(cards)}.map((c: any) => encodeCard({{from:'',toy:'penguin',year:2027,...c}}))))"
    run = subprocess.run([f'{GAME}/node_modules/.bin/tsx', '-e', js], cwd=GAME, capture_output=True, text=True)
    return json.loads(run.stdout)


class Phone:
    """One visitor with a browser of their own."""

    def __init__(self, browser, size=(360, 640), lang='fr-FR', ua=ANDROID, calm=False, dpr=1, when=None, script=SHARE):
        self.c = browser.new_context(viewport={'width': size[0], 'height': size[1]}, locale=lang, user_agent=ua, device_scale_factor=dpr, has_touch=True, is_mobile=True,
                                     reduced_motion='reduce' if calm else 'no-preference')
        self.errors = []
        self.p = self.c.new_page()
        self.p.on('pageerror', lambda e: self.errors.append(str(e)))
        self.p.on('console', lambda m: self.errors.append(m.text) if m.type == 'error' else None)
        self.c.route(re.compile(r'^https?://(?!127\.0\.0\.1)'), lambda r: r.abort())
        if script:
            self.p.add_init_script(script)
        if when:
            self.p.clock.set_fixed_time(when)

    def open(self, path):
        self.p.goto(HOME + path)
        self.p.wait_for_function('window.__g || !location.search.includes("debug")')
        return self.p

    def card(self, code, real=False):
        # `real`: the toys in 3D, drawn without a graphics chip (slow); else their pictures, as on a phone without one.
        self.open(f'/play/?debug{"" if real else "&live"}&card={code}')
        return self.p

    def step(self, name, ms=15000):
        self.p.wait_for_function(f"__g.cards.step === '{name}'", timeout=ms)

    def solve(self, left=0):
        self.step('board')
        self.p.wait_for_timeout(500)
        return self.p.evaluate(SOLVE, left)

    def end(self):
        self.p.wait_for_selector('.c-done', timeout=30000)

    def close(self, name):
        check(not self.errors, f'{name}: no error in the browser', self.errors[:3])
        self.c.close()


def site(browser):
    for o in OCCASIONS:
        for lang, texts in TEXTS.items():
            page = open(f'{DIST}/card/{o}/{lang}/index.html', encoding='utf-8').read()
            get = lambda k: (re.search(rf'<meta property="{k}" content="([^"]*)"', page) or ['', ''])[1]
            check(texts[o]['title'].replace("'", '&#x27;') == get('og:title') and get('og:image') == f'{BASE}/img/cards/{o}.jpg', f'card/{o}/{lang}: title and picture', get('og:title'))
            check(f'<html lang="{CFG["languages"][lang]["hreflang"]}"' in page and ('dir="rtl"' in page) == (lang == 'ar') and len(page) < 4000 and page.index('location.replace') < 500, f'card/{o}/{lang}: small, hands over first')
        size = os.path.getsize(f'{DIST}/img/cards/{o}.jpg')
        check(size < 290_000, f'{o}: the picture is light enough for WhatsApp', size)
    code = codes([{'occasion': 'newyear', 'to': 'Léa'}])[0]
    f = Phone(browser)
    f.p.goto(f'{HOME}/card/newyear/fr/#{code}')
    f.p.wait_for_selector('.c-gift h1')
    check(f.p.url == f'{HOME}/card/play/?card={code}', 'the page of a card hands over to the game', f.p.url)
    check('Léa' in f.p.inner_text('.c-gift h1'), 'the gift says for whom it is')
    f.p.wait_for_function("document.querySelector('.bd-pic.on')")
    f.p.tap('#c-open')
    f.p.wait_for_selector('#c-row')
    f.p.wait_for_timeout(2500)
    for path, step in (('/card/', '#maker #to'), ('/card/play/?card=new', '#c-send'), ('/card/newyear/fr/', '.c-lost'), ('/card/newyear/', '.c-lost')):
        f.p.goto(HOME + path)
        check(bool(f.p.wait_for_selector(step, timeout=15000)), f'{path} without a code')
    f.p.goto(f'{HOME}/card/play/?card={code}')
    check(f.p.evaluate("!!document.querySelector('link[rel=preload][href$=\"gift.webp\"]')"), 'the picture of the gift comes along with the page')
    f.close('site')


def friend(browser):
    lea, moved, sakura = codes([{'occasion': 'newyear', 'to': 'Léa', 'from': 'Marco'}, {'occasion': 'birthday', 'to': '<b>x', 'from': ''}, {'occasion': 'luck', 'to': 'さくら', 'from': '健太', 'toy': 'clover'}])
    f = Phone(browser)
    p = f.card(lea)
    f.step('gift')
    before = p.evaluate('JSON.stringify(__g.store.data)')
    check(p.inner_text('.c-gift h1').replace('\u2068', '').replace('\u2069', '') == 'Pour Léa' and 'Marco' in p.inner_text('.c-tag'), 'the gift: for Léa, from Marco')
    check(p.inner_text('#c-open') == 'Ouvrir', 'one button: open')
    p.tap('#c-open')
    f.step('board')
    p.wait_for_timeout(900)
    check(p.evaluate('__g.view.pointer && __g.view.hint >= 0'), 'a hand shows the first arrow')
    # A blocked arrow, touched on the canvas like a finger does: nothing is lost, nothing is said.
    blocked = p.evaluate("() => { const b = __g.cards.run.board; const a = b.arrows.find((x) => x && !b.probe(x.id).free); __g.cards.tap(a.id, -1); return [b.remaining === b.arrows.length, document.querySelectorAll('.modal:not(.hidden)').length]; }")
    check(blocked == [True, 0], 'a blocked arrow costs nothing', blocked)
    # The arrow under the hand, with a real touch.
    at = p.evaluate("() => { const v = __g.view, a = v.board.get(v.hint), w = v.level.w, c = a.cells[a.cells.length - 1]; return [v.sx((c % w) + .5), v.sy(Math.floor(c / w) + .5)]; }")
    n = p.evaluate('__g.cards.run.board.remaining')
    p.touchscreen.tap(*at)
    p.wait_for_timeout(300)
    check(p.evaluate('__g.cards.run.board.remaining') == n - 1, 'a touch on the arrow lets it go')
    check(f.solve(0) == 0, 'the board can be solved')
    f.step('end')
    p.wait_for_selector('.says .c-say')
    check(re.sub('[\u2068\u2069]', '', p.inner_text('.c-say b')).replace('\u00a0', ' ') == 'Bonne année, Léa !', 'the toy says the wish in the language of the reader', p.inner_text('.c-say b'))
    check(p.locator('.ct img').get_attribute('src').endswith('penguin.webp'), 'the toy that was chosen')
    f.end()
    check(p.inner_text('#c-own') == 'Envoyer ma carte' and p.inner_text('#c-play') == 'Jouer à Fletch', 'the way on')
    check('utm_source%3Dcard' in p.get_attribute('.c-app', 'href'), 'Android: the way to the app')
    check(p.evaluate('JSON.stringify(__g.store.data)') == before, 'a card changes nothing in the saved game')
    check('card=' in p.url, 'a reload opens the card again')
    p.tap('#c-again')
    p.wait_for_selector('.says .c-say')
    f.end()
    check(p.locator('.ct').count() == 1, 'the end again: one toy')
    p.tap('#c-own')
    f.step('make')
    check(p.locator('#c-occ .on').get_attribute('data-o') in ('newyear', 'birthday') and p.input_value('#c-to') == '', 'send your own card')
    p.tap('#c-back')
    p.wait_for_selector('#scr-home:not(.hidden)')
    check('card=' not in p.url, 'the address is clean afterwards', p.url)
    f.close('friend')
    # Somebody new goes on to the first board of the game; broken codes; a name in Japanese.
    f = Phone(browser, lang='ja-JP', ua=IN_APP, calm=True, script='delete Navigator.prototype.share;')
    p = f.card(sakura)
    p.tap('#c-open')
    f.step('board')
    check(p.inner_text('.c-top h2') == 'さくら' and not p.evaluate('__g.cards.run.pic.spelled'), 'Japanese: the sign on the board, the name above it')
    f.solve(0)
    f.end()
    check('さくら' in p.inner_text('.c-say b') and p.locator('.c-app').count() == 0, 'calm, inside Instagram on an iPhone: the end, no link to Google Play')
    p.tap('#c-play')
    p.wait_for_selector('#hud-top:not(.hidden)')
    check(p.evaluate('__g.play && __g.play.kind + __g.play.n') == 'level1', 'play Fletch: the first board (4.0.2: level 1)')
    f.close('Japanese')
    f = Phone(browser)
    for bad in ('', 'xxxx', lea[:-3], lea[:5] + 'A' + lea[6:], moved[::-1]):
        p = f.card(bad)
        check(p.evaluate('__g.cards.step') == 'lost', f'broken code {bad!r}: a friendly page')
    p.tap('#c-make')
    f.step('make')
    f.close('broken codes')


def toys(browser):
    """The real toy in 3D: it comes after the board, sings, can be poked and goes away again."""
    code = codes([{'occasion': 'newyear', 'to': 'Léa', 'toy': 'penguin'}])[0]
    f = Phone(browser)
    seen = []
    f.p.on('request', lambda r: seen.append(r.url.split('/')[-1]))
    p = f.card(code, real=True)
    p.wait_for_timeout(1500)
    check(not any(u.endswith('.bin') for u in seen), 'the toy is not loaded before the board', seen)
    p.tap('#c-open')
    f.step('board')
    p.wait_for_timeout(3500)
    check('penguin.bin' in seen, 'the toy is loaded while the board is played')
    f.solve(0)
    p.wait_for_selector('.toy-canvas', timeout=30000)
    p.wait_for_selector('.says', timeout=40000)
    check(p.locator('.ct').count() == 0, 'the real toy, not its picture')
    f.end()
    p.tap('#c-again')
    p.wait_for_selector('.says', timeout=40000)
    check(p.locator('.toy-canvas').count() == 1, 'again: one toy')
    f.end()
    p.tap('#c-play')
    p.wait_for_selector('#hud-top:not(.hidden)')
    check(p.locator('.toy-canvas').count() == 0 and not p.evaluate("document.getElementById('app').classList.contains('card-toy')"), 'it leaves with the card')
    f.close('toys')


def sender(browser):
    f = Phone(browser, when='2026-12-30T10:00:00')
    p = f.open('/play/?debug&live')
    p.evaluate('__g.setSave({ level: 12, born: 30, wins: 11 })')
    p.wait_for_selector('#a-card.first')
    # 4.0.1 (second round): the card is a gift at the top of the home screen, opposite the gear (as a wide card under
    # « Play » it asked for as much attention as the game). At the turn of the year it has a gold ring.
    gift = p.evaluate("(() => { const r = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; }; const g = document.querySelector('#a-card'); return { gift: r('#a-card'), gear: r('#a-settings'), play: r('#a-play'), wide: innerWidth, ring: /0px 0px 0px 2.5px/.test(getComputedStyle(g).boxShadow), label: g.getAttribute('aria-label') || '', inRow: !!g.closest('.home-actions') }; })()")
    check(not gift['inRow'] and gift['gift'][3] <= gift['play'][1] and gift['gift'][0] < gift['wide'] / 2 < gift['gear'][0] and abs(gift['gift'][1] - gift['gear'][1]) <= 2 and gift['ring'] and len(gift['label']) > 8,
          'the last days of the year: the card is a gift with a gold ring at the top of the home screen, opposite the gear', gift)
    p.tap('#a-card')
    f.step('make')
    check(p.locator('#c-occ button').first.get_attribute('data-o') == 'newyear' and p.locator('#c-toys button').count() == 6, 'New Year first, six toys')
    p.tap('#c-send')
    check(p.evaluate('__sent.length') == 0 and p.locator('#c-to.bad').count() == 1, 'no name: nothing is sent')
    p.fill('#c-to', 'salope')
    p.tap('#c-send')
    check(p.evaluate('__sent.length') == 0, 'no insults')
    p.fill('#c-to', 'Maximilianus www.x.y')
    p.locator('#c-to').blur()
    check(p.input_value('#c-to') == 'Maximilianus', 'at most twelve letters', p.input_value('#c-to'))
    before = p.evaluate("JSON.stringify(__g.cards.run.level.arrows)")
    p.fill('#c-to', ' Zoé ')
    p.fill('#c-from', 'Marco')
    p.wait_for_function("(b) => JSON.stringify(__g.cards.run.level.arrows) !== b", arg=before, timeout=15000)  # slow machines need a moment for the new name
    p.wait_for_timeout(500)
    same = p.evaluate("JSON.stringify(__g.cards.run.level.arrows)")
    p.tap('#c-toys button:nth-child(2)')
    p.tap('#c-send')
    text = p.evaluate('__sent[0]')
    m = re.search(rf'^🎆 Zoé, .+{re.escape(BASE)}/card/newyear/fr/#([\w-]+)$', text or '')
    check(bool(m), 'a short text and the link', text)
    check(len(text) < 190 and 'Zo' not in m[1], 'short, and the name is not in the address', len(text))
    p.goto(f'{HOME}/card/newyear/fr/#{m[1]}')
    p.wait_for_selector('.c-gift h1')
    check('Zoé' in p.inner_text('.c-gift h1') and 'Marco' in p.inner_text('.c-tag'), 'the friend gets this card')
    p = f.card(m[1])
    p.tap('#c-open')
    f.step('board')
    check(p.evaluate("JSON.stringify(__g.cards.run.level.arrows)") == same and p.evaluate('__g.cards.card.toy') == 'snowman', 'the board of the preview is the board of the friend')
    # From a finished picture: its toy comes along. The own name is remembered.
    p = f.open('/play/?debug&live')
    p.evaluate("__g.picture(2)")
    p.wait_for_timeout(700)
    p.evaluate('__g.solve(1)')
    p.wait_for_selector('.pic-win .mbtn', timeout=30000)
    p.wait_for_timeout(600)
    p.locator('.pic-win .mbtn', has_text='Offrir ce jouet').tap()
    f.step('make')
    check(p.locator('#c-toys .on').get_attribute('data-k') == 'fox' and p.input_value('#c-from') == 'Marco', 'send the toy of a finished picture')
    p.tap('#c-occ [data-o=luck]')
    check(p.locator('#c-toys .on').get_attribute('data-k') == 'fox', 'it stays when the occasion changes')
    p.keyboard.press('Escape')
    p.wait_for_selector('#scr-home:not(.hidden)')
    f.close('sender')
    f = Phone(browser, when='2027-03-05T10:00:00', lang='en-GB')
    p = f.open('/play/?debug&live')
    p.evaluate('__g.setSave({ level: 12, born: 30, wins: 11 })')
    spring = p.evaluate("(() => { const g = document.querySelector('#a-card'); return { there: !!g, first: g.classList.contains('first'), ring: /0px 0px 0px 2.5px/.test(getComputedStyle(g).boxShadow) }; })()")  # 5.0: the corner buttons have a shade; the ring is the gold line
    check(spring == {'there': True, 'first': False, 'ring': False}, 'in spring the gift is there too, without its ring', spring)
    p.tap('#a-card')
    check(p.locator('#c-occ [data-o=newyear]').count() == 0, 'no New Year in spring')
    # The keyboard: only the names and the board above them.
    p.tap('#c-to')
    p.set_viewport_size({'width': 360, 'height': 340})
    p.wait_for_timeout(400)
    check(p.locator('#c-send').is_hidden() and p.evaluate('__g.view.canvas.style.opacity') == '1', 'the keyboard is there: the board stays in view')
    f.close('spring')


def look(browser):
    """Every screen on small, usual and lying phones, in both themes, right to left, with the longest names."""
    longest = [{'occasion': 'newyear', 'to': 'Maximilian', 'from': 'Christiane'}, {'occasion': 'birthday', 'to': 'WWWWWWWWWW', 'from': 'MMMMMMMMMM', 'toy': 'cake'},
               {'occasion': 'thinking', 'to': 'محمد', 'from': 'فاطمة', 'toy': 'heart'}, {'occasion': 'thanks', 'to': 'กิตติศักดิ์', 'from': 'Щербаков', 'toy': 'bee'}]
    all_codes = codes(longest)
    runs = [((360, 640), 'fr-FR', 'dark', 0), ((320, 568), 'fr-FR', 'light', 1), ((360, 560), 'ar', 'dark', 2), ((412, 915), 'th-TH', 'light', 3), ((740, 360), 'fr-FR', 'dark', 0), ((820, 1180), 'en-US', 'light', 1)]
    for size, lang, theme, i in runs:
        name = f'{size[0]}x{size[1]} {lang} {theme}'
        f = Phone(browser, size=size, lang=lang, calm=True)
        f.p.add_init_script("window.__theme = '%s'" % theme)
        p = f.card(all_codes[i])
        p.evaluate("t => { __g.store.data.settings.theme = t; __g.applySettings(); __g.cards.h.layout(); }", theme)
        for step in ('gift', 'board', 'end', 'make'):
            if step == 'board':
                p.tap('#c-open')
                f.step('board')
            if step == 'end':
                f.solve(0)
                f.end()
            if step == 'make':
                p.tap('#c-own')
                f.step('make')
            p.wait_for_timeout(250)
            bad = p.evaluate(OUTSIDE)
            check(not bad, f'{name}, {step}: everything fits', bad[:4])
        f.close(name)


def speed(browser):
    """What a card downloads before its board can be played, and how long that takes on a slow network (1.5 Mbit/s, 150 ms)."""
    code = codes([{'occasion': 'newyear', 'to': 'Léa', 'from': 'Marco'}])[0]
    f = Phone(browser)
    net = f.c.new_cdp_session(f.p)
    net.send('Network.enable')
    net.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': 1.5e6 / 8, 'uploadThroughput': 0.75e6 / 8})
    got = {}
    names = {}
    net.on('Network.responseReceived', lambda e: names.__setitem__(e['requestId'], e['response']['url']))
    net.on('Network.loadingFinished', lambda e: got.__setitem__(e['requestId'], e['encodedDataLength']))
    t0 = time.time()
    f.p.goto(f'{HOME}/card/newyear/fr/#{code}', wait_until='commit')
    f.p.wait_for_selector('#c-open')
    gift = time.time() - t0
    first = sum(got.values())
    f.p.wait_for_function("document.querySelector('.bd-pic.on') && [...document.querySelectorAll('.c-box img')].every((i) => i.complete && i.naturalWidth)", timeout=30000)
    ready = time.time() - t0
    f.p.tap('#c-open')
    f.p.wait_for_selector('#c-row')
    f.p.wait_for_timeout(400)
    board = sum(v for k, v in got.items() if '/sound/' not in names.get(k, ''))
    sounds = sum(v for k, v in got.items() if '/sound/' in names.get(k, ''))
    print(f'a card on 1.5 Mbit/s: gift after {gift:.1f} s ({first / 1000:.0f} kB), its pictures after {ready:.1f} s, board: {board / 1000:.0f} kB (and {sounds / 1000:.0f} kB of instruments meanwhile)')
    check(board < 1_200_000, 'less than 1.2 MB before the board', board)
    check(gift < 5.5, 'the gift is there in less than 5.5 s', gift)  # (800 kB: 4.3 s of it on the line)
    order = [u.split('/')[-1][:24] for u in names.values()]
    sound = next((i for i, n in enumerate(order) if n.endswith('.mp3')), 99)
    check(sound > max(i for i, n in enumerate(order) if n.startswith(('winter', 'gift'))), 'sounds wait for the pictures of the gift', order)
    f.close('speed')


def sheet(browser, out):
    from PIL import Image
    a = codes([{'occasion': 'newyear', 'to': 'Léa', 'from': 'Marco'}, {'occasion': 'birthday', 'to': 'Chloé', 'from': 'Papa', 'toy': 'cake'}, {'occasion': 'thinking', 'to': 'ليلى', 'from': 'محمد', 'toy': 'heart'},
               {'occasion': 'luck', 'to': 'さくら', 'from': '健太', 'toy': 'clover'}, {'occasion': 'thanks', 'to': 'Alexandre', 'from': '', 'toy': 'sunflower'}])
    rows = [((360, 640), 'fr-FR', 'dark', a[0]), ((412, 860), 'fr-FR', 'light', a[1]), ((360, 640), 'ar', 'dark', a[2]), ((412, 860), 'ja-JP', 'light', a[3]), ((360, 640), 'en-US', 'light', a[4])]
    H = 520
    strips = []
    for size, lang, theme, code in rows:
        f = Phone(browser, size=size, lang=lang, dpr=1.25)
        p = f.card(code, real=True)
        p.evaluate("t => { __g.store.data.settings.theme = t; __g.applySettings(); __g.cards.h.layout(); }", theme)
        shots = []

        def snap():
            p.screenshot(path='/tmp/card-shot.png')
            im = Image.open('/tmp/card-shot.png').convert('RGB')
            shots.append(im.resize((round(im.width * H / im.height), H), Image.LANCZOS))
        p.wait_for_timeout(1500)
        snap()
        p.tap('#c-open')
        f.step('board')
        p.wait_for_timeout(1500)
        snap()
        f.solve(p.evaluate('Math.round(__g.cards.run.total * .45)'))
        p.wait_for_timeout(900)
        snap()
        p.wait_for_timeout(2500)  # the toy is on its way
        f.solve(0)
        p.wait_for_selector('.says', timeout=40000)
        p.wait_for_timeout(500)
        snap()
        f.end()
        p.tap('#c-own')
        f.step('make')
        p.fill('#c-to', {'fr-FR': 'Tom', 'ar': 'نور', 'ja-JP': 'はると', 'en-US': 'Olivia'}[lang])
        p.wait_for_timeout(2600)
        snap()
        strips.append(shots)
        f.close(f'sheet {lang}')
    W = max(sum(i.width + 6 for i in s) for s in strips)
    big = Image.new('RGB', (W, len(strips) * (H + 6) + 160), (20, 20, 24))
    for y, s in enumerate(strips):
        x = 0
        for i in s:
            big.paste(i, (x, y * (H + 6)))
            x += i.width + 6
    # Last row: what a messenger shows of each card.
    for k, o in enumerate(OCCASIONS):
        big.paste(Image.open(f'{DIST}/img/cards/{o}.jpg').resize((290, 152), Image.LANCZOS), (k * 298, len(strips) * (H + 6)))
    big.save(out, quality=88)
    print(out, big.size)


if __name__ == '__main__':
    parts = sys.argv[1:]
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), lambda *a, **k: Server(*a, directory=DIST, **k))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    HOME = f'http://127.0.0.1:{server.server_port}'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=ARGS)
        if parts and parts[0] == 'sheet':
            sheet(browser, parts[1])
        else:
            for part in (site, friend, toys, sender, look, speed):
                if parts and part.__name__ not in parts:
                    continue
                t = time.time()
                try:
                    part(browser)
                except Exception as e:  # a part that breaks off is a failure, the others still run
                    check(False, f'{part.__name__} broke off', str(e).split('\n')[0])
                print(f'{part.__name__}: {time.time() - t:.0f} s', flush=True)
        browser.close()
    print(f'{passed} passed, {len(fails)} failed')
    sys.exit(1 if fails else 0)
