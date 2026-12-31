"""Every screen of the game as a player sees it: python3 gallery.py [parts...] ; pictures /home/claude/review/v5/<part>-NN-name.jpg and sheets."""
import sys, json, threading, http.server, functools, pathlib, traceback
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import io
DIST = __import__('os').environ.get('DIST5', '/home/claude/wt/v5/game/dist'); OUT = pathlib.Path('/home/claude/review/v5')
CHIP = open('/home/claude/wt/v5/tools/e2e_back.py').read().split('CHIP = """')[1].split('"""')[0]
GL = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def copyfile(self, s, o):
        try: super().copyfile(s, o)
        except (BrokenPipeError, ConnectionResetError): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=DIST)); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_address[1]}/index.html?debug&nolite&ads=off'
SEEN = {'lock': True, 'fog': True, 'bomb': True, 'zoom': True, 'blocked': True, 'peek': True, 'review': 9, 'offer3d': True, 'pic': True, 'isle': True, 'duel': True}
SAVE = {'v': 1, 'level': 24, 'wins': 23, 'born': 40, 'pics': {'1': 3, '2': 3, '3': 2, '4': 3, '8': 3}, 'stars': {str(i): 3 if i % 3 else 2 for i in range(1, 24)}, 'settings': {'style': 'family', 'view': '2d', 'clock': False, 'theme': 'dark'}, 'seen': SEEN}
class G:
    def __init__(s, part, save=None, w=390, h=844, lang='fr-CH', fresh=False, **settings):
        s.part = part; s.n = 0; s.names = []; s.pw = sync_playwright().start(); s.br = s.pw.chromium.launch(args=GL); s.errs = []
        s.c = s.br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=float(__import__('os').environ.get('DSF','2')), has_touch=True, is_mobile=True, locale=lang, timezone_id='Europe/Zurich'); s.c.add_init_script(CHIP); s.p = p = s.c.new_page()
        p.on('pageerror', lambda e: s.errs.append('PAGE ' + str(e)[:300])); p.on('console', lambda m: s.errs.append(m.text[:200]) if m.type == 'error' and 'vibrate' not in m.text else None)
        if not fresh:
            sv = json.loads(json.dumps(SAVE)); sv.update(save or {}); sv['settings'].update(settings)
            p.goto(BASE); p.wait_for_timeout(300); p.evaluate("s => { __g.store.flush = () => {}; __g.store.save = () => {}; localStorage.setItem('fletch.save.v1', s); }", json.dumps(sv))
        p.goto(BASE); p.wait_for_timeout(1400)
    def ev(s, js, a=None): return s.p.evaluate(js, a) if a is not None else s.p.evaluate(js)
    def wait(s, ms): s.p.wait_for_timeout(ms)
    def shot(s, name, js=None, ms=700):
        try:
            if js: s.ev(js)
            s.wait(ms); s.n += 1; f = f'{s.part}-{s.n:02d}-{name}'
            Image.open(io.BytesIO(s.p.screenshot())).convert('RGB').save(OUT / f'{f}.jpg', quality=90); s.names.append(f)
        except Exception as e: print('  !!', s.part, name, str(e).split('\n')[0][:160])
    def end(s, cols=6):
        s.br.close(); s.pw.stop(); sheet(s.part, s.names, cols); print(s.part, len(s.names), 'pictures', 'ERRORS ' + str(s.errs[:4]) if s.errs else '')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 19)
def sheet(part, names, cols=6, w=330):
    if not names: return
    I = [Image.open(OUT / f'{n}.jpg') for n in names]; h = max(round(i.height * w / i.width) for i in I) + 30; rows = -(-len(I) // cols); S = Image.new('RGB', (min(cols, len(I)) * (w + 8), rows * (h + 8)), '#777'); d = ImageDraw.Draw(S)
    for k, (n, i) in enumerate(zip(names, I)):
        x, y = k % cols * (w + 8), k // cols * (h + 8); d.text((x + 6, y + 4), n.split('-', 1)[1], font=F, fill='#fff'); S.paste(i.resize((w, round(i.height * w / i.width)), Image.LANCZOS), (x, y + 28))
    S.save(OUT / f'_{part}.jpg', quality=86)
def first():
    g = G('first', fresh=True); g.shot('start', ms=1600); g.shot('level1-tip', ms=1500)
    for _ in range(3): g.ev("(() => { const p = __g.play; if (p && p.board && p.board.remaining) __g.tap(p.board.bestHint()); })()"); g.wait(500)
    g.shot('level1-play', ms=100)
    for _ in range(40): g.ev("(() => { const p = __g.play; if (p && p.n === 1 && p.board.remaining) __g.tap(p.board.bestHint()); })()"); g.wait(150)
    g.shot('after-level1', ms=900); g.shot('level2', "__g.begin('level', 2, 0)", 1300); g.shot('level3', "__g.begin('level', 3, 0)", 1300); g.shot('chooser', "__g.back()", 1500); g.end()
def homes():
    g = G('home')
    g.shot('family-2d-night', ms=1500); g.shot('family-2d-day', "__g.change({ theme: 'light' })", 1200)
    g.shot('family-3d', "__g.change({ theme: 'dark', view: '3d' })", 6000)
    g.shot('plain-2d', "__g.change({ style: 'pure', view: '2d' })", 2500); g.shot('plain-2d-day', "__g.change({ theme: 'light' })", 1500); g.shot('plain-3d', "__g.change({ theme: 'dark', view: '3d' })", 6000)
    g.shot('new-player', "__g.setSave({ level: 2, pics: {}, stars: { 1: 3 }, settings: { style: 'family', view: '2d' } })", 1500); g.shot('level-88', "__g.setSave({ level: 88 })", 1500); g.shot('level-240', "__g.setSave({ level: 240 })", 1500); g.end()
def play2():
    for st in ('family', 'pure'):
        g = G('2d-' + st, style=st, save={'level': 260})
        for n in (4, 12, 24, 47, 60, 96, 137, 210): g.shot(f'level{n}', f"__g.begin('level', {n}, 0)", 1500)
        g.shot('half', "(() => { __g.begin('level', 24, 0); })()", 900)
        for _ in range(9): g.ev("__g.tap(__g.play.board.bestHint())"); g.wait(120)
        g.shot('chain', ms=60); g.shot('slip', "(() => { const p = __g.play; for (const a of p.board.arrows) { if (a && !p.board.isFree(a.id)) { __g.tap(a.id); break; } } })()", 260)
        g.shot('win', "(() => { const go = () => { const p = __g.play; if (p.board.remaining) { __g.tap(p.board.bestHint()); setTimeout(go, 70); } }; go(); })()", 6500)
        g.shot('daily-play', "__g.begin('daily', 0, __g.today())", 1500); g.shot('blitz', "__g.openScreen('blitz')", 2500); g.end()
def pics():
    g = G('picture'); g.shot('fox', "__g.picture(2)", 1500); g.shot('half', "__g.solve(.6)", 1200); g.shot('win', "__g.solve(1)", 9000); g.shot('album', "__g.ui.closeModal(false); __g.album()", 1500); g.shot('panda', "__g.picture(9)", 1500); g.end()
def three():
    for st in ('family', 'pure'):
        for th in (('dark', 'light') if st == 'family' else ('dark',)):
            g = G('3d-' + st + ('-day' if th == 'light' else ''), style=st, view='3d', theme=th, save={'d3': {'family': {'level': 7}, 'pure': {'level': 7}}}); g.shot('home', ms=3500)
            g.ev("document.querySelector('#a-play').click()"); g.shot('open', ms=4000)
            for _ in range(6):
                try: g.ev("(() => { const p = __g.mode3.page.play; const f = p.board.frees(); if (f.length) p.tap(f[0]); })()")
                except Exception as e: print('3d', str(e)[:100]); break
                g.wait(260)
            g.shot('play', ms=300); g.end()
def dialogs(**kw):
    import os
    tag = os.environ.get('TAG', ''); K = dict(a.split('=') for a in os.environ.get('OPT', '').split() if a); w = int(K.pop('w', 390)); h = int(K.pop('h', 844)); lang = K.pop('lang', 'fr-CH')
    g = G('dlg' + tag, save={'level': 137, 'hints': 0}, w=w, h=h, lang=lang, **K)
    g.shot('hint', "__g.begin('level', 24, 0); __g.store.data.hints = 0; __g.play.freeHint = false; __g.hint()", 1200)
    g.shot('hearts', "__g.ui.closeModal(false); (() => { const p = __g.play; p.hearts = 0; __g.failed(p, 'hearts'); })()", 900)
    g.shot('bomb', "__g.ui.closeModal(false); (() => { const p = __g.play; p.over = false; __g.failed(p, 'bomb'); })()", 900)
    g.shot('again', "__g.ui.closeModal(false); __g.begin('level', 60, 0); (() => { for (let i = 0; i < 14; i++) __g.tap(__g.play.board.bestHint()); __g.askRestart ? __g.askRestart() : document.querySelector('#b-restart').click(); })()", 1500)
    g.shot('reset', "__g.ui.closeModal(false); __g.openSettings(); (() => { const b = document.querySelector('#s-reset'); b && b.click(); })()", 900)
    g.shot('backup', "__g.ui.closeModal(false); __g.progress.exportSave()", 700); g.shot('import', "__g.ui.closeModal(false); __g.progress.importSave()", 700)
    g.shot('offer3d', "__g.ui.closeModal(false); __g.showHome(); __g.store.data.seen.offer3d = false; void (__g.offer3d && __g.offer3d())", 900)
    g.shot('toast', "__g.ui.closeModal(false); __g.showHome(); __g.ui.toast('Copié dans le presse-papiers')", 500)
    g.shot('blitz-ready', "__g.openScreen('blitz')", 1200); g.shot('blitz', ms=4500)
    for _ in range(12): g.ev("(() => { const p = __g.play; if (p && p.board.remaining) __g.tap(p.board.bestHint()); })()"); g.wait(90)
    g.shot('blitz-chain', ms=60); g.shot('blitz-quit', "__g.leave()", 700); g.ev("document.querySelector('#sheet .mbtn') && document.querySelector('#sheet .mbtn').click()")
    g.shot('blitz-end', "(() => { const r = __g.play && __g.play.rush; if (r) { r.left = 0.2; } })()", 5000); g.end()
def menus():
    g = G('menu', save={'level': 137, 'daily': None} if False else {'level': 137})
    g.shot('levels', "__g.openLevels()", 1200); g.shot('daily', "__g.openDaily()", 1200); g.shot('settings', "__g.openSettings()", 900)
    g.ev("(() => { const s = document.querySelector('#screen-settings .scroll, #screen-settings, .settings .scroll'); if (s) s.scrollTop = 900; })()"); g.shot('settings-low', ms=400)
    g.shot('stats', "__g.store.data.stats.playMs = 4e7; __g.store.data.stats.arrows = 12345; __g.openStats()", 900); g.shot('missions', "__g.ui.closeModal(false); __g.openMissions()", 900); g.shot('howto', "__g.ui.closeModal(false); __g.howTo()", 900)
    g.shot('style-page', "__g.ui.closeModal(false); __g.showHome(); __g.askStyle(undefined, true)", 1500); g.shot('hint-offer', "__g.chooser && __g.chooser.close(); __g.chooser = null; __g.begin('level', 24, 0); __g.store.data.hints = 0; __g.play.freeHint = false; __g.hint()", 1200)
    g.shot('hearts', "(() => { __g.ui.closeModal(false); __g.begin('level', 60, 0); const p = __g.play; for (let k = 0; k < 3; k++) for (const a of p.board.arrows) if (a && !p.board.isFree(a.id)) { __g.tap(a.id); break; } })()", 1700); g.shot('pause', "__g.ui.closeModal(false); __g.begin('level', 24, 0); __g.pause()", 900); g.end()
def fresh5():
    g = G('new'); g.shot('duel', "__g.openScreen('duel')", 900); g.shot('cup', "document.querySelector('.du-hub [data-do=cup]').click()", 900); g.shot('arena-start', "__g.duel.against(0)", 3500)
    for _ in range(14): g.ev("__g.duel.arena && __g.duel.arena.auto()"); g.wait(330)
    g.shot('arena', ms=60); g.shot('isle', "__g.duel.close(); __g.openScreen('isle')", 7000); g.shot('isle-near', "__g.isle.visit('fox')", 3500); g.end()
if __name__ == '__main__':
    P = dict(first=first, homes=homes, play2=play2, pics=pics, three=three, menus=menus, new=fresh5, dialogs=dialogs)
    for k in (sys.argv[1:] or P):
        try: P[k]()
        except Exception: traceback.print_exc()
