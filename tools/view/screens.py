"""Every screen of the game that is not a 3D scene, for the art direction of the menus: python3 screens.py OUTDIR [parts=home,menus,…] [w=412 h=860] [lang=fr-CH] [theme=dark] [style=family] [view=2d] [dsf=1.5] [tag=x] [cols=8] [keep=1] [check=1] [chip=pretend]
One picture per screen (OUTDIR/<tag>-<part>-NN-name.jpg; keep=0: only the sheets stay) and one contact sheet per part (OUTDIR/_<tag>-<part>.jpg).
chip=pretend: the graphics chip only pretends (tools/online/pretend_gpu.js): no 3D in the pictures, but the pages of the races in seconds
check=1: also what lookover.py finds (pale or cut words, targets too small for a finger) → OUTDIR/<tag>-<part>.txt"""
import sys, os, io, json, threading, http.server, functools, pathlib, traceback, time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lookover import look

OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
K = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a)
W, H = int(K.get('w', 412)), int(K.get('h', 860))
LANG, THEME, STYLE, VIEW = K.get('lang', 'fr-CH'), K.get('theme', 'dark'), K.get('style', 'family'), K.get('view', '2d')
DSF = float(K.get('dsf', 1.5)); TAG = K.get('tag', f'{W}x{H}-{LANG[:2]}-{STYLE[:3]}-{"day" if THEME == "light" else "night"}'); COLS = int(K.get('cols', 8))
DIST = K.get('dist') or os.environ.get('DIST5') or str(pathlib.Path(__file__).resolve().parents[2] / 'game' / 'dist')
GL = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']


class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def copyfile(self, s, o):
        try: super().copyfile(s, o)
        except (BrokenPipeError, ConnectionResetError): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=DIST)); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_address[1]}/index.html?debug&nolite&ads=off'
SEEN = {'lock': True, 'fog': True, 'bomb': True, 'zoom': True, 'blocked': True, 'peek': True, 'review': 9, 'offer3d': True, 'pic': True, 'isle': True, 'duel': True}
SAVE = {'v': 1, 'level': 137, 'wins': 136, 'born': 40, 'hints': 3, 'pics': {'1': 3, '2': 3, '3': 2, '4': 3, '6': 1, '8': 3, '9': 3, '12': 2}, 'stars': {str(i): 3 if i % 3 else 2 for i in range(1, 137)}, 'chests': {str(i): True for i in range(1, 6)},
        'settings': {'clock': False}, 'seen': SEEN,
        'fan': {'free': {'size': 2, 'grade': 1, 'won': 12, 'seed': 7, 'best': {'2-1': 154}, 'done': {'2-1': 5}}, 'gold': {'at': 14, 'stars': {str(i): 3 if i % 4 else 2 for i in range(1, 14)}}, 'clean': {'best': 212, 'seed': 0, 'i': 0, 'arrows': 0}, 'tower': {'floor': 23, 'best': 27, 'hearts': 2, 'turn': 0, 'saved': False}}}
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17)
except OSError: F = ImageFont.load_default()


class G:
    def __init__(s, part, save=None, fresh=False, **settings):
        s.part = part; s.names = []; s.errs = []; s.bad = []; s.pw = sync_playwright().start(); s.br = s.pw.chromium.launch(args=['--no-sandbox', '--disable-gpu'] if K.get('chip') == 'pretend' else GL)
        s.c = s.br.new_context(viewport={'width': W, 'height': H}, device_scale_factor=DSF, has_touch=True, is_mobile=True, locale=LANG, timezone_id='Europe/Zurich'); s.p = p = s.c.new_page()
        p.on('pageerror', lambda e: s.errs.append('PAGE ' + str(e)[:300])); p.on('response', lambda r: s.errs.append(f'{r.status} ' + r.url.split('/', 3)[-1][:120]) if r.status >= 400 else None); p.on('console', lambda m: s.errs.append(m.text[:200]) if m.type == 'error' and 'vibrate' not in m.text else None)
        if K.get('chip') == 'pretend': p.add_init_script(path=str(pathlib.Path(__file__).resolve().parents[1] / 'online' / 'pretend_gpu.js'))
        if not fresh:
            sv = json.loads(json.dumps(SAVE)); sv.update(save or {}); sv['settings'] = {**SAVE['settings'], 'style': STYLE, 'view': VIEW, 'theme': THEME, **settings}
            p.add_init_script("if (!sessionStorage.once) { sessionStorage.once = 1; localStorage['fletch.save.v1'] = " + json.dumps(json.dumps(sv)) + '; }')
        p.goto(BASE + ('&choose' if fresh else '')); p.wait_for_function('() => window.__g', timeout=60000); p.wait_for_timeout(1300)
    def ev(s, js, a=None): return s.p.evaluate(js, a) if a is not None else s.p.evaluate(js)
    def wait(s, ms): s.p.wait_for_timeout(ms)
    def until(s, js, ms=60000): s.p.wait_for_function(js, timeout=ms)
    def shot(s, name, js=None, ms=800):
        try:
            if js: s.ev(js)
            s.wait(ms); f = f'{TAG}-{s.part}-{len(s.names) + 1:02d}-{name}'
            Image.open(io.BytesIO(s.p.screenshot(timeout=120000))).convert('RGB').save(OUT / f'{f}.jpg', quality=88); s.names.append(f)
            if K.get('check') == '1': s.bad += [f'{name}: {b}' for b in dict.fromkeys(look(s.p, DSF))]
        except Exception as e: print('  !!', s.part, name, str(e).split('\n')[0][:200], flush=True)
    def end(s):
        if K.get('check') == '1': (OUT / f'{TAG}-{s.part}.txt').write_text('\n'.join(s.bad) + '\n'); print(TAG, s.part, len(s.bad), 'remarks', flush=True)
        s.br.close(); s.pw.stop(); sheet(f'{TAG}-{s.part}', s.names); print(TAG, s.part, len(s.names), 'pictures', ('ERRORS ' + str(s.errs[:4])) if s.errs else '', flush=True)


def sheet(part, names, cols=COLS, w=0):
    if not names: return
    I = [Image.open(OUT / f'{n}.jpg') for n in names]; wide = I[0].width > I[0].height
    if wide: cols = max(2, cols // 2)
    w = w or (560 if wide else 330); h = max(round(i.height * w / i.width) for i in I) + 26; rows = -(-len(I) // cols); Z = Image.new('RGB', (min(cols, len(I)) * (w + 8), rows * (h + 8)), '#777'); d = ImageDraw.Draw(Z)
    for k, (n, i) in enumerate(zip(names, I)):
        x, y = k % cols * (w + 8), k // cols * (h + 8); d.text((x + 6, y + 3), n[len(part) + 1:], font=F, fill='#fff'); Z.paste(i.resize((w, round(i.height * w / i.width)), Image.LANCZOS), (x, y + 24))
    Z.save(OUT / f'_{part}.jpg', quality=86)
    if K.get('keep') == '0': [(OUT / f'{n}.jpg').unlink() for n in names]


CLOSE = "__g.ui.closeModal(false); "


def first():
    g = G('first', fresh=True); g.shot('start', ms=1200); g.shot('chooser', "__g.askStyle(() => {})", 1200)
    g.shot('level1', "(() => { __g.chooser && __g.chooser.close(); __g.chooser = null; __g.store.data.settings.style = 'family'; __g.applySettings(); __g.begin('level', 1, 0); })()", 1600); g.shot('level3', "__g.begin('level', 3, 0)", 1500); g.shot('home-new', "__g.setSave({ level: 2, pics: {}, stars: { 1: 3 } })", 1500); g.shot('home-9', "__g.setSave({ level: 9, pics: { 1: 3 } })", 1500); g.end()


def home():
    g = G('home'); g.shot('home', ms=1200); g.shot('home-24', "__g.setSave({ level: 24 })", 1400); g.shot('home-260', "__g.setSave({ level: 260 })", 1500)
    g.shot('home-3d', "__g.change({ view: '3d' })", 5000); g.shot('panel', "__g.change({ view: '2d' }); __g.askStyle(undefined, true)", 1500); g.end()


def menus():
    g = G('menus'); g.shot('worlds', "__g.openLevels()", 1300); g.shot('world', "__g.ui.renderLevels(__g.store.data, 7)", 900); g.shot('daily', "__g.openDaily()", 1200)
    g.shot('stats', "(() => { const s = __g.store.data.stats, w = Math.floor((Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000) + 3) / 7); Object.assign(s, { playMs: 4e7, arrows: 12345, weeks: [[w, 812, 31, 24, 54e5, 14], [w - 1, 640, 40, 19, 42e5, 11]], steps: [[12, 300, 4, 9], [80, 2400, 60, 14], [22, 900, 51, 12], [3, 140, 20, 8]] }); __g.openStats(); })()", 900); g.ev("document.querySelector('#scr-stats .scroll').scrollTop = 300"); g.shot('stats-b', ms=300); g.shot('missions', CLOSE + "__g.openMissions()", 900)
    g.shot('trophies', CLOSE + "__g.openTrophies()", 900); g.ev("document.querySelector('#scr-stats .scroll').scrollTop = 1100"); g.shot('trophies-b', ms=300)
    g.shot('settings', "__g.openSettings()", 900)
    for k, y in (('b', 640), ('c', 1300), ('d', 9999)): g.ev(f"document.querySelector('#scr-settings .scroll').scrollTop = {y}"); g.shot('settings-' + k, ms=300)
    g.shot('howto', "__g.howTo()", 1200); g.shot('album', CLOSE + "__g.album()", 1500); g.shot('album-big', "document.querySelector('#scr-album [data-pic]')?.click()", 1200)
    g.shot('cards', CLOSE + "__g.openCards ? __g.openCards() : document.querySelector('#a-card')?.click()", 1800); g.end()


def play():
    g = G('play'); g.shot('level', "__g.begin('level', 47, 0)", 1500); g.shot('pause', "__g.pause()", 900)
    g.shot('chest', CLOSE + "__g.showHome(); __g.progress.chestMoment({ w: 3, hints: 3 }, () => {})", 350); g.shot('chest-open', ms=1500)
    g.ev(CLOSE + "__g.begin('level', 24, 0)"); g.wait(1200); g.ev("(() => { const go = () => { const p = __g.play; if (p.board.remaining) { __g.tap(p.board.bestHint()); setTimeout(go, 60); } }; go(); })()")
    try: g.until("document.querySelector('.wstars').classList.contains('on')", 20000)
    except Exception: pass
    g.shot('win', ms=420); g.shot('win-b', ms=350); g.shot('next', ms=1700)
    g.shot('hint', "__g.begin('level', 24, 0); __g.store.data.hints = 0; __g.play.freeHint = false; __g.hint()", 1200)
    g.shot('hearts', CLOSE + "(() => { const p = __g.play; p.hearts = 0; __g.failed(p, 'hearts'); })()", 900); g.shot('bomb', CLOSE + "(() => { const p = __g.play; p.over = false; __g.failed(p, 'bomb'); })()", 900)
    g.shot('again', CLOSE + "__g.begin('level', 60, 0); (() => { for (let i = 0; i < 14; i++) __g.tap(__g.play.board.bestHint()); document.querySelector('#b-restart').click(); })()", 1500)
    g.shot('reset', CLOSE + "__g.showHome(); __g.askReset()", 900); g.shot('backup', CLOSE + "__g.progress.exportSave()", 700); g.shot('import', CLOSE + "__g.progress.importSave()", 700)
    g.shot('offer3d', CLOSE + "__g.showHome(); __g.store.data.seen.offer3d = false; void (__g.offer3d && __g.offer3d())", 1100)
    g.shot('toast', CLOSE + "__g.showHome(); __g.ui.toast('Copié dans le presse-papiers')", 500)
    g.shot('picture', CLOSE + "__g.picture(2)", 1500); g.ev("__g.solve(1)")
    try: g.until("document.querySelector('#modal:not(.hidden) #sheet h2')", 30000)
    except Exception: pass
    g.shot('picture-win', ms=1500); g.end()


def modes():
    g = G('modes'); g.shot('fans', "__g.openScreen('fans')", 1000)
    for n in ('free', 'gold', 'clean', 'tower', 'wind', 'thread', 'shop'): g.shot(n, f"__g.fans ? __g.fans.open('{n}') : __g.openScreen('{n}')", 1000)
    g.shot('shop-b', "document.querySelector('.shop [data-act=arrow]')?.click(); document.querySelector('.shop [data-act=propose]')?.click(); document.querySelector('.shop [data-act=keep]')?.click()", 900); g.shot('shop-c', "(() => { const s = document.querySelector('#scr-fans .scroll'); if (s) s.scrollTop = 9999; })()", 500)
    g.shot('blitz-ready', "__g.showHome(); __g.openScreen('blitz')", 1300); g.shot('blitz', ms=4500)
    g.shot('blitz-end', "(() => { for (let i = 0; i < 9; i++) { const p = __g.play; if (p && p.board.remaining) __g.tap(p.board.bestHint()); } const r = __g.play && __g.play.rush; if (r) { r.left = 0.2; } })()", 5000)
    try: g.ev("() => { const r = __g.play && __g.play.rush; if (r) r.left = 1; }"); g.until("document.querySelector('#modal:not(.hidden) .rush-res')", 30000); g.shot('blitz-res', ms=1100)
    except Exception as e: print('blitz-res', str(e)[:80])
    g.shot('duel', CLOSE + "__g.showHome(); __g.openScreen('duel')", 1200); g.shot('who', "document.querySelector('.du-hub .du-mine')?.click()", 900); g.ev("(document.querySelector('.du-box [data-do=no], .du-box .x, .du-box [data-do=shut]') || document.querySelector('.du-box')?.parentElement)?.click()"); g.wait(400); g.shot('duel-cup', "document.querySelector('.du-hub [data-do=cup]')?.click()", 1200); g.shot('duel-two', "__g.duel.open(); document.querySelector('.du-hub [data-do=two]')?.click()", 1200)
    g.shot('duel-start', "__g.duel.against(0)", 3600); g.shot('age', "__g.duel.leaveArena && __g.duel.leaveArena(); __g.duel.close(); __g.openScreen('duel'); __g.duel.online && __g.duel.online()", 1800)
    g.shot('online', "document.querySelector('.age-x')?.click(); __g.store.data.age = { g: 3, at: Date.now() }; __g.duel.online && __g.duel.online()", 1800); g.end()


def isle():
    g = G('isle', save={'isle': {'told': 3, 'here': ['fox', 'rabbit', 'teddy', 'penguin', 'panda', 'lion', 'whale', 'plane', 'train', 'cactus', 'castle', 'bee']}})
    g.ev("__g.openScreen('isle')"); g.wait(600); g.shot('loading', ms=10); g.until("() => __g.isle.life && document.querySelector('.is-page.on')", 120000); g.shot('isle', ms=2500)
    g.p.click('[data-do=play]'); g.shot('games', ms=1000); g.ev("document.querySelector('.is-games [data-do=no], .is-sheet [data-do=no], [data-do=shut]')?.click()"); g.end()


def long():
    w = {f'{k}.1': '3332231' for k in range(0, 90)}; m = {'1.1': '3' * 20, '2.1': '33323323332333233323', '3.1': '3332132', '1.2': '331'}
    g = G('long', save={'long': {'master': m, 'week': w, 'road': {'1': 14}, 'arrows': 1240}, 'steps': {'master': 1}})
    g.shot('hub', "__g.openLong ? __g.openLong() : __g.long.open()", 1000)
    for n in ('master', 'week', 'road', 'tour'): g.shot(n, f"__g.long.open('{n}')", 900)
    g.shot('world', "__g.long.open('master'); document.querySelector('#scr-fans [data-go=world][data-n=\"3\"]').click()", 900)
    g.shot('steps', "__g.openLevels(); document.querySelector('.lg-step').click()", 1100)
    g.shot('sets', CLOSE + "__g.openScreen('sets')", 6000); g.shot('set-shown', "document.querySelectorAll('#scr-fans [data-set]')[2].click()", 3000); g.end()


def kart():
    K_ = "__g.kart."; g = G('kart', save={'kart': {'coins': 140, 'cars': ['kart', 'formula', 'duck'], 'cups': {'sun.1': 2}, 'seen': ['steer', 'slide', 'item', 'start']}})
    g.ev("__g.openScreen('kart')"); g.wait(500); g.shot('loading', ms=10); g.until("() => __g.kart.show && __g.kart.car && !document.querySelector('.kt-veil.on')", 120000); g.shot('garage', ms=2500)
    g.ev("() => { const s = __g.kart.show; s.stop(); s.play = () => {}; }")                                    # (the car stands still from here on: the pages are what is looked at)
    g.shot('races', "__g.kart.pick('race')", 1500); g.ev("(() => { const s = document.querySelector('.kt-cups'); if (s) s.scrollTop = 9999; })()"); g.shot('races-b', ms=500); g.shot('trial', "__g.kart.unpick(); __g.kart.pick('trial')", 1300)
    for n, js in (('ask', "ask('')"), ('hub', 'hub()'), ('type', "type('0312')"), ('seek', "busy('…')")): g.shot('net-' + n, f"(() => {{ const o = {K_}online; o.{js}; }})()", 700)
    for n, f in (('friend', 'true'), ('anybody', 'false')):
        g.shot('net-' + n, "(() => { const o = __g.kart.online, P = [7, 31, 64, 12, 45, 3, 58, 22].map((n, i) => ({ y: i * 2 + 1, n })).slice(0, " + ('8' if f == 'true' else '3') + "); o.code = '0312213012'; o.room = { friend: " + f + ", host: 0, seat: 0, cls: 1, seats: P.map((_, i) => i), person: (i) => P[i] ?? null }; try { o.waiting(); } finally { o.room = null; } })()", 700)
    try:
        g.ev("() => { __g.kart.unpick(); __g.kart.pick('race'); document.querySelector('.kt-pick [data-do=cup]').click(); }"); g.shot('load', ms=700); g.until("() => __g.kart.view === 'race' && !document.querySelector('.kt-veil.on')", 180000); g.ev("() => __g.kart.show.stop()")
        g.ev("() => { __g.kart.ff(11); const k = __g.kart.race.karts.find((k) => !k.mind); k.item = 'arrow3'; k.uses = 3; __g.kart.ff(0.1); }"); g.shot('race', ms=900); g.shot('stop', "__g.kart.pause()", 700); g.ev("document.querySelector('.kt-stop [data-do=goon]').click()"); g.ev("() => __g.kart.show.stop()")
        for _ in range(60):
            if g.ev("() => __g.kart.view === 'end' && !!document.querySelector('.kt-res')"): break
            g.ev("() => { __g.kart.ff(__g.kart.view === 'end' ? 1.2 : 8, true); }")
        g.shot('results', ms=1500); g.ev("() => { window.__was = document.querySelector('.kt-ui').innerHTML; }")
        for n, f in (('friends', 'true'), ('strangers', 'false')):                                             # eight people from the net at the end of a race
            g.shot('net-end-' + n, "(() => { const o = __g.kart.online, R = __g.kart.race, self = R.karts.findIndex((k) => !k.mind), N = [7, 31, 64, 12, 45, 3, 58, 22]; o.link = { finished() {}, face: (i) => ({ computer: false, me: i === self, seat: i, name: N[i], away: false }), seatOf: [0, 1, 2, 3, 4, 5, 6, 7], self, people: 8 }; o.race = R; o.room = { friend: " + f + ", host: 0, seat: 0, finish: () => null, person: (i) => ({ n: N[i], y: 1 }) }; o.endAt = 1; try { o.results(); } finally { o.link = o.race = o.room = null; } })()", 900)
        g.ev("() => { const ui = document.querySelector('.kt-ui'); ui.innerHTML = window.__was; delete ui.dataset.res; }"); g.shot('table', "document.querySelector('.kt-res [data-do=table]')?.click()", 1600)
        g.ev("() => { const K = __g.kart; K.tour = K.tour ?? { cup: 'sun', at: 4, grid: [], points: {}, won: {} }; K.tour.at = 4; K.tour.points[K.tour.grid.find((q) => q.person).toy] = 40; void K.finale(); }"); g.until("() => document.querySelector('.kt-prize') && !document.querySelector('.kt-veil.on')", 120000); g.shot('prize', ms=2500)
    except Exception as e: print('  !! race', str(e).split('\n')[0][:200], flush=True)
    g.end()


def new():
    """The review of 31 Dec: « what's new » for a player of 4.0, the closed door of the garage before and after its picture has come, the door to the races over the net."""
    sv = {'kart': {'coins': 140, 'cars': ['kart', 'formula', 'duck'], 'cups': {'sun.1': 2}, 'seen': ['steer', 'slide', 'item', 'start']}}
    g = G('new', save=sv); g.ev("__g.store.data.seen.news5 = false; __g.news()"); g.shot('news', ms=800); g.ev("__g.ui.closeModal(true)")
    g.p.route('**/garage-door.webp', lambda r: r.abort()); g.ev("__g.openScreen('kart')"); g.wait(500); g.shot('door-bare', ms=10); g.br.close(); g.pw.stop()
    h = G('new', save=sv); h.names = list(g.names); h.bad = list(g.bad); h.ev("__g.openScreen('kart')"); h.wait(500); h.shot('door', ms=10)
    h.until("() => __g.kart.show && __g.kart.car && !document.querySelector('.kt-veil.on')", 120000); h.shot('net-hub', "__g.kart.online.hub()", 800); h.end()


P = dict(first=first, home=home, menus=menus, play=play, modes=modes, long=long, isle=isle, kart=kart, new=new)
if __name__ == '__main__':
    for k in K.get('parts', ','.join(P)).split(','):
        t = time.time()
        try: P[k]()
        except Exception: traceback.print_exc()
        print(k, round(time.time() - t), 's', flush=True)
