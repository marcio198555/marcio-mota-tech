"""End-to-end test of how the 3D view starts and gives way (2.1): no graphics chip, a fast one, a slow one, a lost one, an app that died.

Usage: python3 tools/e2e_gpu.py
"""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'game', 'dist', 'index.html') + '?ads=off&debug&live'
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']
# The test computer has no graphics chip: this one says that it has.
CHIP = """(() => { const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (k, o) { if (o && k === 'webgl2') { o = { ...o, failIfMajorPerformanceCaveat: false }; window.__asked = (window.__asked || 0) + 1; } return get.call(this, k, o); };
  const P = WebGL2RenderingContext.prototype, par = P.getParameter;
  P.getParameter = function (n) { return n === 0x9246 ? 'Mali-G57' : par.call(this, n); };
  const sync = P.getSyncParameter, fence = P.fenceSync; const born = new WeakMap();
  P.fenceSync = function (a, b) { const s = fence.call(this, a, b); born.set(s, performance.now()); return s; };
  P.getSyncParameter = function (s, n) { return performance.now() - born.get(s) < (window.__chipMs || 0) ? 0x9118 : 0x9119; }; })()"""
SAVE = """(() => { if (!localStorage.getItem('fletch.save.v1')) localStorage.setItem('fletch.save.v1', JSON.stringify({ v: 4, level: 30, seen: { zoom: true, peek: true, tap: true, blocked: true } })); })()"""
passed, failed = 0, []


def check(ok, what):
    global passed
    print(('  ok   ' if ok else '  FAIL ') + what)
    if ok:
        passed += 1
    else:
        failed.append(what)


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=GL)

        def page(*scripts, small=True):
            ctx = browser.new_context(viewport={'width': 240, 'height': 400} if small else {'width': 412, 'height': 915}, device_scale_factor=1 if small else 2.5, has_touch=True)
            pg = ctx.new_page()
            pg.errors = []
            pg.on('pageerror', lambda e: pg.errors.append(str(e)))
            pg.on('console', lambda m: pg.errors.append(m.text) if m.type == 'error' else None)
            for s in (SAVE,) + scripts:
                pg.add_init_script(s)
            pg.goto(URL)
            return pg

        state = """() => { const c = __g.view.clay; return { lite: document.documentElement.dataset.lite || '', dpr: __g.view.canvas.width / __g.view.canvas.clientWidth, ready: c.ready, w: c.canvas.width, scale: c.scale, stopped: c.stopped, guard: localStorage.getItem('fletch.3d'), asked: window.__asked || 0 }; }"""
        drawn = """() => { const g = __g, c = document.getElementById('clay'), u = document.getElementById('under'), b = document.getElementById('board'); return { board: g.play.board.remaining, tiles: c.width > 1 }; }"""

        print('no graphics chip')
        pg = page(small=False)
        pg.wait_for_timeout(900)
        s = pg.evaluate(state)
        check(s['lite'] == '1' and s['dpr'] <= 1.26, 'the light way of drawing: %s' % s)
        land = pg.evaluate("() => { const c = document.querySelector('canvas.bd-pic'), i = document.querySelector('img.bd-pic'); return [c && c.classList.contains('on'), c && c.width, i.hidden, i.getAttribute('src')]; }")
        check(land == [True, 360, True, None], 'a small landscape instead of the big one: %s' % land)
        check(not s['ready'] and s['w'] == 1 and s['stopped'], 'flat arrows, and no memory for the 3D view: %s' % s)
        check(s['guard'] is None, 'this is no accident: nothing is counted')
        pg.evaluate("__g.begin('level', 5, 0)")
        pg.wait_for_timeout(1500)
        ink = pg.evaluate("""() => { let n = 0; for (const id of ['under', 'board']) { const e = document.getElementById(id), k = e.getContext('2d').getImageData(0, 0, e.width, e.height).data; for (let i = 3; i < k.length; i += 4) if (k[i] > 200) n++; } return n; }""")
        check(ink > 2000, 'the flat arrows are on the board (%d pixels)' % ink)
        check(not pg.errors, 'no error: %s' % pg.errors[:2])
        pg.context.close()

        print('a phone with a graphics chip')
        pg = page(CHIP)
        check(pg.evaluate("localStorage.getItem('fletch.3d')") == '1', 'the start is counted at first')
        pg.wait_for_function("__g.view.clay.ready", timeout=8000)
        pg.evaluate("__g.begin('level', 5, 0)")
        pg.wait_for_timeout(1500)
        s = pg.evaluate(state)
        check(s['ready'] and s['w'] == 240 and s['scale'] == 1 and not s['lite'], '3D arrows at full size: %s' % s)
        pg.wait_for_function("localStorage.getItem('fletch.3d') === null", timeout=20000)
        check(True, 'after some seconds of pictures the start is no longer counted')
        pg.evaluate("document.getElementById('clay').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
        pg.wait_for_timeout(500)
        s = pg.evaluate(state)
        check(not s['ready'] and s['w'] == 1, 'the phone takes the chip away: flat arrows')
        check(not pg.errors, 'no error: %s' % pg.errors[:2])
        pg.context.close()

        print('a slow graphics chip')
        pg = page(CHIP, 'window.__chipMs = 420')
        pg.wait_for_function("__g.view.clay.ready", timeout=8000)
        pg.evaluate("__g.begin('level', 5, 0)")
        seen = []
        for _ in range(60):
            pg.wait_for_timeout(250)
            pg.evaluate("(() => { const p = __g.play; if (p && p.board.remaining > 1) __g.tap(p.board.bestHint()); else __g.begin('level', 5, 0); })()")
            s = pg.evaluate(state)
            seen.append(s['scale'])
            if s['stopped']:
                break
        check(0.5 in seen, 'first half of the pixels: %s' % sorted(set(seen)))
        check(s['stopped'] and s['w'] == 1, 'then flat arrows: %s' % s)
        check(not s['lite'], 'the phone draws fast enough otherwise: nothing else changes')
        pg.evaluate("(() => { const v = __g.view; let t = performance.now(); for (let i = 0; i < 40; i++) v.pace(t += 110, true); })()")
        pg.wait_for_timeout(700)
        s = pg.evaluate(state)
        check(s['lite'] == '1', 'pictures still come too slowly: the light way')
        pg.screenshot(path='/tmp/lite.png')
        check(not pg.errors, 'no error: %s' % pg.errors[:2])
        pg.context.close()

        print('an app that died twice while the 3D view was starting')
        pg = page(CHIP, "if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('fletch.3d', '2'); }")
        got = [pg.evaluate(state)]
        for _ in range(7):
            pg.evaluate("window.dispatchEvent(new Event('x'))")
            pg.goto(URL)
            pg.wait_for_timeout(250)
            got.append(pg.evaluate(state))
        check([g['asked'] for g in got] == [0] * 6 + [1, 1], 'six starts without it, then it may try again: %s' % [(g['asked'], g['guard']) for g in got])
        check(not pg.errors, 'no error: %s' % pg.errors[:2])
        browser.close()
    print('%d passed, %d failed' % (passed, len(failed)))
    for f in failed:
        print('FAILED: ' + f)
    sys.exit(1 if failed else 0)


main()
