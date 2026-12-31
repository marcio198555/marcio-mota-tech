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


# The bridge of the Android app, as far as an ad needs it.
BRIDGE = """window.FletchNative = { showInterstitial() { window.__asked2 = (window.__asked2 || 0) + 1; }, showRewarded() {}, rewardedReady: () => true, breakReady: () => true, curtain(n) { window.__land = n; },
  haptic() {}, openUrl() {}, exitApp() {}, appVersion: () => '3.0.1', saveState() {}, loadState: () => '', review() {}, adChoicesRequired: () => false, showAdChoices() {}, setTheme() {}, setSound() {}, startAds() {},
  askConsent() { setTimeout(() => window.__fletch.consentDone(false), 5); } };"""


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
            # While the graphics process of this test browser starts again (we have just stopped it on purpose), the browser
            # cannot take a picture of the page at all: that is the tool, not the game. So it tries again for a moment.
            for left in range(5, -1, -1):
                try:
                    return pg.screenshot(path='%s/%s.png' % (OUT, name))
                except Exception as e:
                    if not left or 'Unable to capture screenshot' not in str(e): raise
                    pg.wait_for_timeout(400)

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
            if differ(one, f[-1]) >= 0.06: print('   backdrop:', pg.evaluate("(() => { const b = document.querySelector('.backdrop'), d = b.querySelector('.bd-dof'); return [b.className, d ? d.className + ' ' + getComputedStyle(d).opacity + ' ' + d.style.visibility + ' ' + d.width : null]; })()"))
            print('   difference over time: ' + ' '.join('%.2f' % differ(one, x) for x in f))
            n = pg.evaluate("__g.play.board.remaining"); pg.evaluate("__g.tap(__g.play.board.bestHint())"); pg.wait_for_timeout(900)
            check(pg.evaluate("__g.play.board.remaining") < n, 'and the game goes on: an arrow flies')
        ctx.close()

        # 3.0.1, the whole way with the bridge of the Android app: a level is won, the curtain closes, the game gives its memory
        # back, the ad takes the screen and the phone takes the graphics memory (`crash`), the ad is closed, the next board comes.
        for crash in ('', 'during', 'after'):
            print('the ad between two boards, graphics memory lost: %s' % (crash or 'never'))
            ctx = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=1.5, has_touch=True)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)))
            for s in (SAVE, CHIP, BRIDGE): pg.add_init_script(s)
            pg.goto(URL.replace('ads=off&', ''))
            pg.wait_for_function("__g.view.clay.ready", timeout=20000)
            pg.evaluate("__g.native.startAds()")
            pg.evaluate("__g.begin('level', 24, 0)"); pg.wait_for_timeout(2500)
            check(pg.evaluate("__fletch.awake()"), 'the page is well')
            pg.evaluate("(() => { const s = __g.store.data; s.wins = 40; s.age = { g: 3, at: Date.now() }; s.ads.since = 99; s.ads.lastAt = 0; void __g.comeNext(__g.play, { n: 24, stars: 3, secs: 20, gain: '', picture: 0, palette: '' }, 0); })()")
            pg.wait_for_timeout(200); shot('c%s-0-closing' % crash)
            pg.wait_for_function("window.__asked2 === 1", timeout=5000)
            shot('c%s-1-shut' % crash)
            size = pg.evaluate("['board','under','clay'].map(i => document.getElementById(i).width * document.getElementById(i).height).concat([...document.querySelectorAll('.backdrop canvas:not(.bd-soft):not(.bd-dof)')].map(c => c.width * c.height))")
            check(max(size) == 1, 'during the ad the game keeps no picture in the graphics memory: %s' % size)
            check(pg.evaluate("window.__land") in ('lagoon', 'lagoon-day', 'meadow', 'meadow-day') or pg.evaluate("window.__land"), 'Android knows the landscape: %s' % pg.evaluate("window.__land"))
            check(not pg.evaluate("__fletch.awake()"), 'it does not say that it is ready')
            pg.evaluate("__fletch.pause()"); pg.evaluate(HIDE, True); pg.wait_for_timeout(500)
            if crash == 'during': cdp.send('Browser.crashGpuProcess'); pg.wait_for_timeout(700)
            pg.evaluate(HIDE, False); pg.evaluate("__fletch.resume()")
            if crash == 'after': cdp.send('Browser.crashGpuProcess')
            pg.evaluate("__fletch.interstitialDone()")
            t0 = pg.evaluate("performance.now()"); pics = []
            pg.evaluate("(() => { const f = () => __fletch.awake() ? (window.__ready = performance.now()) : setTimeout(f, 20); f(); })()")
            for i in range(7): pg.wait_for_timeout(300); pics.append(shot('c%s-2-%d' % (crash, i)))
            pg.wait_for_function("window.__ready", timeout=9000)
            print('   everything is painted after %d ms' % (pg.evaluate("window.__ready") - t0))
            pg.wait_for_timeout(1200); s = pg.evaluate(STATE); a = pg.evaluate(INK); shot('c%s-3-board' % crash)
            check(pg.evaluate("__g.play.n") == 25 and a['under'] > 1000 and s['ready'], 'the next board is there, with its plate, in 3D: %s %s' % (s, a))
            white = [i for i, x in enumerate(pics) if sum(Image.open(io.BytesIO(x)).convert('L').histogram()[245:]) > 0.5 * 618 * 1372]
            check(not white, 'no white picture on the way: %s' % white)
            check(not pg.evaluate("document.querySelector('.curtain').classList.contains('on') || !!document.documentElement.dataset.shut"), 'the curtain is open')
            n = pg.evaluate("__g.play.board.remaining"); pg.evaluate("__g.tap(__g.play.board.bestHint())"); pg.wait_for_timeout(900)
            check(pg.evaluate("__g.play.board.remaining") < n, 'and the game goes on')
            ctx.close()
        check(not errs, 'no error: %s' % errs[:3])
        b.close()
    print('FAILED: %d' % len(bad) if bad else 'ALL OK')
    sys.exit(bool(bad))


if __name__ == '__main__':
    main()
