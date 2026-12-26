"""End-to-end test (3.0.1): the game comes back from an ad. Phones may take the graphics memory away meanwhile: the GPU process is really
ended here, so every canvas (3D and flat) loses its picture, as on a phone.

Usage: python3 tools/e2e_back.py [folder for pictures]
"""
import io, os, sys
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'game', 'dist', 'index.html') + '?ads=off&debug&live'
# The test computer has no graphics chip: this one says that it has.
CHIP = """(() => { const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (k, o) { if (o && k === 'webgl2') { o = { ...o, failIfMajorPerformanceCaveat: false }; window.__asked = (window.__asked || 0) + 1; } return get.call(this, k, o); };
  const P = WebGL2RenderingContext.prototype, par = P.getParameter;
  P.getParameter = function (n) { return n === 0x9246 ? 'Mali-G57' : par.call(this, n); };
  const sync = P.getSyncParameter, fence = P.fenceSync; const born = new WeakMap();
  P.fenceSync = function (a, b) { const s = fence.call(this, a, b); born.set(s, performance.now()); return s; };
  P.getSyncParameter = function (s, n) { return performance.now() - born.get(s) < (window.__chipMs || 0) ? 0x9118 : 0x9119; }; })()"""
SAVE = """(() => { if (!localStorage.getItem('fletch.save.v1')) localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 4, level: 30, seen: { zoom: true, peek: true, tap: true, blocked: true } })); })()"""

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/back'
os.makedirs(OUT, exist_ok=True)
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-gpu-process-crash-limit', '--disable-domain-blocking-for-3d-apis']
bad = []


def check(ok, what):
    print(('  ok   ' if ok else '  FAIL ') + what)
    if not ok: bad.append(what)


INK = """() => { const o = {}; for (const id of ['under', 'board']) { const e = document.getElementById(id); const c = document.createElement('canvas'); c.width = 60; c.height = 120; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(e, 0, 0, 60, 120); const d = g.getImageData(0, 0, 60, 120).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) n++; o[id] = n; } return o; }"""
STATE = """() => { const c = __g.view.clay, d = document.querySelector('.bd-deep'); return { ready: c.ready, scale: c.scale, lite: document.documentElement.dataset.lite || '', deep: !!d && !d.hidden && d.classList.contains('on') }; }"""
# What the page notices of an ad: it is hidden, its graphics memory goes, it is shown again.
HIDE = """(on) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => on ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }"""


def differ(a, b):
    """Share of the points that look different in two pictures."""
    x, y = (Image.open(io.BytesIO(p)).convert('L').resize((103, 229)) for p in (a, b))
    h = ImageChops.difference(x, y).histogram()
    return sum(h[28:]) / sum(h)


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=GL)
        ctx = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=1.5, has_touch=True)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        for s in (SAVE, CHIP): pg.add_init_script(s)
        pg.goto(URL)
        cdp = b.new_browser_cdp_session()

        def shot(name):
            p = pg.screenshot(path='%s/%s.png' % (OUT, name)); return p

        def ad(late):
            """An ad, during which the phone takes the graphics memory. `late`: the memory only comes back after the player."""
            pg.evaluate(HIDE, True); pg.wait_for_timeout(700)
            if not late: cdp.send('Browser.crashGpuProcess'); pg.wait_for_timeout(1500)
            pg.evaluate(HIDE, False)
            if late: cdp.send('Browser.crashGpuProcess')

        def film(name, n=8):
            out = []
            for i in range(n):
                pg.wait_for_timeout(350); out.append(shot('%s-%d' % (name, i)))
            return out

        pg.wait_for_function("__g.view.clay.ready", timeout=20000); pg.wait_for_timeout(2500)
        for late in (False, True):
            word = 'the memory comes back %s the player' % ('after' if late else 'before')
            k = 'b' if late else 'a'
            print('home screen: ' + word)
            pg.evaluate("__g.showHome()"); pg.wait_for_timeout(1500); one = shot(k + '1-home'); s = pg.evaluate(STATE)
            check(s['deep'], 'the landscape has depth at first')
            ad(late); f = film(k + '2-home'); s = pg.evaluate(STATE)
            check(s['deep'] and s['ready'], 'landscape and 3D view are back: %s' % s)
            check(differ(one, f[-1]) < 0.12, 'the home screen looks as before (%.3f)' % differ(one, f[-1]))
            print('board: ' + word)
            pg.evaluate("__g.begin('level', 24, 0)"); pg.wait_for_timeout(2500)
            pg.evaluate("[...document.querySelectorAll('.modal button.primary, #modal button')].filter(b => b.getClientRects().length).slice(0, 1).forEach(b => b.click())"); pg.wait_for_timeout(1500)
            a = pg.evaluate(INK); one = shot(k + '3-board'); fine = pg.evaluate(STATE)['scale']
            ad(late); f = film(k + '4-board'); c = pg.evaluate(INK); s = pg.evaluate(STATE)
            check(all(c[x] > a[x] * 0.7 for x in a), 'plate, dots and signs are back: %s, before: %s' % (c, a))
            check(s['ready'] and s['scale'] == fine and not s['lite'], '3D arrows, as sharp as before: %s' % s)
            check(differ(one, f[-1]) < 0.06, 'the board looks as before (%.3f)' % differ(one, f[-1]))
            print('   difference over time: ' + ' '.join('%.2f' % differ(one, x) for x in f))
            n = pg.evaluate("__g.play.board.remaining"); pg.evaluate("__g.tap(__g.play.board.bestHint())"); pg.wait_for_timeout(900)
            check(pg.evaluate("__g.play.board.remaining") < n, 'and the game goes on: an arrow flies')
        check(not errs, 'no error: %s' % errs[:3])
        b.close()
    print('FAILED: %d' % len(bad) if bad else 'ALL OK')
    sys.exit(bool(bad))


if __name__ == '__main__':
    main()
