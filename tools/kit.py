"""Drives the built game in a headless, phone-sized browser: opening it, setting a save and a way to play, flat boards
and 3D levels. Used by tools/e2e_keep.py (4.0.1). The 3D pictures are drawn by the processor on a machine without a
graphics chip: never judge how smooth 3D is from there.
"""
import os
import socket
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

_HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(_HERE, '..', 'game', 'dist')
_BACK = open(os.path.join(_HERE, 'e2e_back.py')).read()
# makes the game believe that a graphics chip is there (without it the game refuses 3D on this machine, as it should)
CHIP = _BACK.split('CHIP = """')[1].split('"""')[0]
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
P3 = '__g.mode3.page'  # the 3D page (only while a 3D level is open)


def _free_port():
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    return port


class Game:
    def __init__(self, width=390, height=844, lang='fr', scale=1, chip=True):
        self.size = (width, height)
        self.port = _free_port()
        self.srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(self.port), '--bind', '127.0.0.1'], cwd=DIST,
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(0.8)
        self.pw = sync_playwright().start()
        self.browser = self.pw.chromium.launch(args=GL)
        self.ctx = self.browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=scale, locale=lang,
                                            has_touch=True, is_mobile=True)
        if chip:
            self.ctx.add_init_script(CHIP)
        self.page = self.ctx.new_page()
        self.errors = []      # errors of the page's own code
        self.failed = []      # requests that failed
        self.page.on('pageerror', lambda e: self.errors.append(str(e)[:300]))
        self.page.on('console', lambda m: self.errors.append('console: ' + m.text[:300]) if m.type == 'error' else None)
        self.page.on('response', lambda r: self.failed.append((r.status, r.url[-80:])) if r.status >= 400 else None)

    # ---- opening -------------------------------------------------------------------------------------------------------
    def url(self, flags='ads=off&debug'):
        return 'http://127.0.0.1:%d/index.html?%s' % (self.port, flags)

    def open(self, flags='ads=off&debug', first_page=False):
        """An existing player on the home screen; first_page=True: a brand-new player on the very first page (style and view)."""
        self.page.goto(self.url(flags + ('&choose' if first_page else '')))
        if first_page:
            self.page.wait_for_selector('.mode-page.two', timeout=40000)
        else:
            self.page.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=40000)
        self.page.wait_for_timeout(900)

    def js(self, code, arg=None):
        return self.page.evaluate(code, arg) if arg is not None else self.page.evaluate(code)

    def wait(self, ms):
        self.page.wait_for_timeout(ms)

    def shot(self, path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        self.page.screenshot(path=path)
        return path

    def tap(self, selector):
        self.page.tap(selector)

    # ---- the player's save and choices -------------------------------------------------------------------------------
    def save(self, level=1, born=30, wins=None, pics=None, lang=None, **more):
        """Replaces the save (flat level reached, days since the first start, ...) and shows the home screen again."""
        data = {'level': level, 'born': born, 'wins': level - 1 if wins is None else wins, 'pics': pics or ({} if level < 4 else {'1': 3, '2': 2})}
        if lang:
            data['settings'] = {'lang': lang}
        data.setdefault('steps', {'asked': 1})  # 5.0: the question about the difficulty is answered
        data.update(more)
        self.js('(d) => { __g.setSave(d); }', data)
        self.wait(600)

    def mode(self, style=None, view=None, hard=None):
        """style 'pure' | 'family'; view '2d' | '3d'; hard 0 easy, 1 medium, 2 hard, 3 expert. Then the home screen."""
        ch = {k: v for k, v in (('style', style), ('view', view), ('hard', hard)) if v is not None}
        self.js('(c) => { __g.change(c); __g.showHome(); }', ch)
        self.wait(700)

    def home(self):
        self.js('() => __g.showHome()')
        self.wait(700)

    # ---- flat boards (2D) ----------------------------------------------------------------------------------------------
    def begin2d(self, n):
        self.js('(n) => __g.begin("level", n, 0)', n)
        self.wait(600)

    def tap_free(self, k=1, gap=130):
        """Taps k arrows that can fly (as a good player would). Returns how many arrows are left."""
        left = None
        for _ in range(k):
            left = self.js('() => { const p = __g.play; const id = p.board.bestHint(); if (id >= 0) __g.tap(id); return p.board.arrows.filter((a) => a).length; }')
            self.wait(gap)
        return left

    def tap_blocked(self):
        """Taps an arrow that is blocked (costs a heart). Returns its id or -1."""
        return self.js('() => { const p = __g.play; for (const a of p.board.arrows) { if (a && !p.board.isFree(a.id)) { __g.tap(a.id); return a.id; } } return -1; }')

    def win2d(self):
        n = self.js('() => __g.play.board.arrows.filter((a) => a).length')
        self.tap_free(n, 90)
        self.wait(1900)

    def state2d(self):
        return self.js('() => { const p = __g.play; return p ? { kind: p.kind, level: p.n, arrows: p.total, done: p.done, hearts: p.hearts, size: [p.level.w, p.level.h], hard: p.hard } : null; }')

    # ---- the 3D journey ------------------------------------------------------------------------------------------------
    def play3d(self):
        """From the home screen with view '3d': taps Play and waits until the level stands (slow here: up to a minute)."""
        self.page.tap('#a-play')
        self.page.wait_for_selector('.box-page', timeout=30000)
        self.page.wait_for_function('%s && %s.play && %s.play.open' % (P3, P3, P3), timeout=120000)
        self.wait(800)

    def tap3d(self, k=1, gap=220):
        """Taps k arrows that can fly. Returns how many pieces are left (0: the level is won; the end takes about 10 s)."""
        left = None
        for _ in range(k):
            left = self.js('() => { const p = %s.play; const f = p.board.frees(); if (f.length) p.tap(f[0]); return p.board.left; }' % P3)
            self.wait(gap)
            if left == 0:
                break
        return left

    def state3d(self):
        return self.js('() => { const q = %s; if (!q || !q.play) return null; const p = q.play; return { pieces: p.board.pieces.length, left: p.board.left, used: p.used, free: p.board.frees().length }; }' % P3)

    def drag(self, x0, y0, x1, y1, steps=8):
        """A finger drag (turns the 3D shape)."""
        m = self.page.mouse
        m.move(x0, y0)
        m.down()
        for i in range(1, steps + 1):
            m.move(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps)
            self.wait(30)
        m.up()
        self.wait(300)

    # ---- the end ---------------------------------------------------------------------------------------------------------
    def close(self):
        try:
            self.browser.close()
            self.pw.stop()
        finally:
            self.srv.terminate()
