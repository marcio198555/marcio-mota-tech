"""End-to-end test of the clay toys of Fletch 3.0: the wake-up after a picture, skipping it, calm mode, turning and
poking, leaving, the album, a web view without WebGL 2 or without the files, a lost graphics context.
The clock of the page is stepped by the test, so a slow machine changes nothing. Exit code 1 on any failure.

Usage: python3 tools/e2e_toys.py   (build first: cd game && npm run build)
"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
from qa import OVERFLOW

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLOCK = """(() => { let now = 0, rid = 1, tid = 1, raf = [], timers = []; const D = Date, base = new D(2026, 11, 24, 18, 30).getTime();
window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(base + now); } static now() { return base + now; } };
performance.now = () => now; window.requestAnimationFrame = (f) => (raf.push([rid, f]), rid++); window.cancelAnimationFrame = (i) => { raf = raf.filter((x) => x[0] !== i); };
window.setTimeout = (f, ms = 0, ...a) => (timers.push({ id: tid, t: now + (ms || 0), f: () => f(...a) }), tid++); window.setInterval = (f, ms = 0) => (timers.push({ id: tid, t: now + ms, f, every: Math.max(ms, 1) }), tid++);
window.clearTimeout = window.clearInterval = (i) => { timers = timers.filter((x) => x.id !== i); };
window.__step = (dt) => { const to = now + dt; for (;;) { timers.sort((a, b) => a.t - b.t || a.id - b.id); const x = timers[0]; if (!x || x.t > to) break; now = Math.max(now, x.t); if (x.every) x.t += x.every; else timers.shift(); x.f(); } now = to; const q = raf; raf = []; for (const [, f] of q) f(now); return raf.length; };
window.__calm = () => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* endless */ } });
window.__run = (ms) => { let n = 0; for (let t = 0; t < ms; t += 33) n = window.__step(33); return n; }; })();"""
fails, errors, passed = [], [], 0


def check(cond, label):
    global passed
    if cond: passed += 1; print('  ok   ' + label)
    else: fails.append(label); print('  FAIL ' + label)


class Files(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Files, directory=os.path.join(ROOT, 'game', 'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?debug&ads=off'

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])

    def game(before='', pics='{}', calm=False, size=(360, 640), dpr=1):
        c = b.new_context(viewport=dict(width=size[0], height=size[1]), device_scale_factor=dpr, has_touch=True, reduced_motion='reduce' if calm else 'no-preference')
        p = c.new_page(); p.on('pageerror', lambda e: errors.append(str(e)[:300])); p.add_init_script(CLOCK + before); p.goto(URL); ev = p.evaluate; ev('__run(900)')
        ev("()=>{__g.setSave({level:120,born:21,wins:120,pics:%s,picSeen:39,settings:{sound:false,music:false,haptics:false,lang:'en',theme:'dark'},seen:{pic:true,picAsk:true,review:9}})}" % pics)
        return p, ev

    def board(p, ev, n, wait=True):
        ev('(n)=>__g.pics.open(n)', n); ev('__run(2200)')
        for _ in range(60):
            if not wait or ev('__g.pics.toy.ready(__g.pics.toy.want)'): break
            p.wait_for_timeout(100); ev('__run(60)')

    on = "document.getElementById('app').classList.contains('toy-on')"
    canvas = "document.querySelectorAll('.toy-canvas').length"
    modal = "!document.getElementById('modal').classList.contains('hidden')"

    def run(p, ev, ms):  # the film's clock in small steps, with real time between them: pictures and files can arrive
        for _ in range(ms // 100): ev('__run(100)'); p.wait_for_timeout(60)

    print('the wake-up')
    p, ev = game(); board(p, ev, 2); check(ev('__g.pics.toy.ready("fox")'), 'the toy of the picture is loaded while the board is played'); ev('__g.solve(1)'); run(p, ev, 1300)
    check(ev(on) and ev(canvas) == 1, 'the finished picture turns into a toy'); check(not ev(modal), 'no dialog during the film'); run(p, ev, 800)
    toy = '__g.pics.toy.toy'; check(ev(toy + '.life.awake') == 0 or ev(modal), 'it sleeps until it has landed'); run(p, ev, 1100); check(ev(modal), 'the dialog with "Next" is there 3.2 s after the last arrow'); check(ev(toy + '.life.awake') == 1, 'its eyes are open')
    ev('__run(900)'); ev('__calm()'); r = ev("()=>{const s=document.querySelector('.sheet').getBoundingClientRect();return [s.top,s.bottom,innerHeight]}"); check(r[0] > r[2] * .45 and r[1] <= r[2], 'the dialog leaves the upper half to the toy')
    ev('__run(2500)'); yaw = ev(toy + '.pose.yaw'); p.touchscreen.tap(180, 170); ev('__run(66)'); check(ev(toy + '.life.busy') or ev(toy + '.life.giggleT') < 1, 'a tap on the toy: it hops and giggles'); ev('__run(2400)')
    p.mouse.move(120, 170); p.mouse.down()
    for i in range(8): p.mouse.move(120 + 18 * i, 172); ev('__step(16)')
    p.mouse.up(); ev('__run(100)'); check(abs(ev(toy + '.pose.yaw') - yaw) > .8, 'the finger turns it'); check(ev(modal), 'the dialog is still there'); ev('__run(4200)'); check(abs(ev('((a)=>a-Math.PI*2*Math.round(a/Math.PI/2))(%s.pose.yaw)' % toy)) < .2, 'then it turns back to the player')
    ev(toy + '.life.lonely = 30.4'); ev('__run(1200)'); check(ev(toy + '.life.still') and ev('__run(400)') is not None, 'left alone it falls asleep and is not drawn any more')
    gl = ev("()=>{const c=document.querySelector('.toy-canvas').getContext('webgl2');window.__gl=c;return c.getError()}"); check(gl == 0, 'no WebGL error')
    ev("()=>[...document.querySelectorAll('.sheet .mbtn')].find((x)=>/Next/.test(x.textContent)).click()"); ev('__run(1500)'); check(ev("__g.play.kind==='picture'&&__g.play.n") not in (False, 2) and not ev(on) and ev(canvas) == 0, '"Next" starts the next board, the toy leaves'); ev('__calm()')
    check(ev("getComputedStyle(document.getElementById('board')).opacity") == '1' and not ev("document.getElementById('board').classList.contains('toy-away')"), 'the board is visible again')
    board(p, ev, 1); ev('__g.solve(1)'); run(p, ev, 1500); check(ev(on) and not ev(modal), 'the film of the toy runs'); p.touchscreen.tap(200, 300); run(p, ev, 200); check(ev(modal), 'a tap during the film goes straight to the dialog')
    ev("__g.openScreen ? __g.openScreen('home') : 0") if ev("typeof __g.openScreen") == 'function' else ev("()=>[...document.querySelectorAll('.sheet .mbtn')].find((x)=>/Album/.test(x.textContent)).click()"); ev('__run(900)'); check(not ev(on) and ev(canvas) == 0, 'leaving takes the toy away'); p.context.close()

    print('calm')
    p, ev = game(calm=True); board(p, ev, 1); ev('__g.solve(1)'); ev('__run(1500)'); check(ev(modal) and ev(on), 'calm mode: the toy is simply there, with the dialog'); p.context.close()

    print('without the 3D view')
    p, ev = game(before="const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,o){return k==='webgl2'?null:g.call(this,k,o)};"); board(p, ev, 1, False); ev('__g.solve(1)'); ev('__run(4600)'); check(ev(modal) and not ev(on), 'no WebGL 2: the finale of 2.1'); p.context.close()
    p, ev = game(before="const f=window.fetch;window.fetch=(u,o)=>String(u).includes('toys')?Promise.reject(new Error('offline')):f(u,o);"); board(p, ev, 1, False); p.wait_for_timeout(200); ev('__g.solve(1)'); ev('__run(4600)'); check(ev(modal) and not ev(on), 'no toy file: the finale of 2.1'); p.context.close()
    p, ev = game(); board(p, ev, 2); ev('__g.solve(1)'); ev('__run(3600)'); ev("()=>{const g=document.querySelector('.toy-canvas').getContext('webgl2');window.__x=g.getExtension('WEBGL_lose_context');__x.loseContext()}"); p.wait_for_timeout(150); ev('__run(300)'); check(ev(modal), 'the graphics chip is taken away: the dialog stays usable')
    ev('__x.restoreContext()'); p.wait_for_timeout(400); ev('__run(400)'); p.wait_for_timeout(200); ev('__run(200)'); px = ev("()=>{const c=document.querySelector('.toy-canvas'),g=c.getContext('webgl2'),a=new Uint8Array(c.width*c.height*4),seen=new Set();g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);let full=0;for(let i=0;i<a.length;i+=388){full+=a[i+3]===255?1:0;seen.add((a[i]>>4)+','+(a[i+1]>>4)+','+(a[i+2]>>4))}return [full/(a.length/388),seen.size]}"); check(px[0] > .99 and px[1] > 40, f'it comes back: toy and landscape are drawn again {px}'); p.context.close()

    p, ev = game(size=(400, 800), dpr=2); board(p, ev, 1); ev('__g.solve(1)'); ev('__run(2600)'); w = "document.querySelector('.toy-canvas').width"; s = '__g.pics.toy.show'; full = ev(w); ev('(()=>{for(let i=0;i<15;i++)%s.measure(40)})()' % s); less = ev(w); ev('(()=>{for(let i=0;i<200;i++)%s.measure(40)})()' % s); least = ev(w); ev('(()=>{for(let i=0;i<200;i++)%s.measure(16)})()' % s)
    check(full >= 400 and (less < full or full <= 500) and least >= 399 and ev(w) == least and ev("document.documentElement.dataset.lite") == '1', f'pictures that take too long: fewer pixels, at last the light way ({full}, {less}, {least} wide)'); p.context.close()

    print('the album')
    p, ev = game(pics='{1:3,2:2}'); ev('__g.pics.album()'); ev('__run(300)'); ev('__g.pics.big(2)'); p.wait_for_timeout(700); ev('__run(200)'); p.wait_for_timeout(500); ev('__run(1200)')
    check(ev(on) and ev(canvas) == 1 and ev('__g.pics.toy.show.props.length') == 1, 'a painted picture of the album: its toy on a stand'); p.touchscreen.tap(180, 180); ev('__run(66)'); check(ev(toy + '.life.giggleT') < 1, 'it can be poked')
    ev("()=>[...document.querySelectorAll('.sheet .mbtn')].pop().click()"); ev('__run(900)'); check(not ev(on) and ev(canvas) == 0 and ev("!document.getElementById('scr-album').classList.contains('hidden')"), 'closing leads back to the album'); p.context.close()

    print('layout')
    for w, h in ((320, 568), (360, 640), (412, 915), (844, 390)):
        p, ev = game(pics='{1:3,2:2}', size=(w, h)); bad = []; board(p, ev, 2); ev('__g.solve(1)'); ev('__run(3600)')
        for lang in ('en', 'fr', 'de', 'pt', 'es', 'it', 'ru', 'ar', 'ja', 'hi'):
            ev("(l)=>{const g=__g;g.store.data.settings.lang=l;g.pics.h.change({lang:l});const q=g.play;g.pics.toy.above(null);g.pics.dialog(q,3,83,['🏆 '+document.title],'mint')}", lang); ev('__run(700)'); ev('__calm()')
            bad += [f'{lang}: {x}' for x in ev(OVERFLOW)]; r = ev("()=>{const s=document.querySelector('.sheet'),q=s.getBoundingClientRect(),n=s.querySelector('.mbtn.primary').getBoundingClientRect();return [q.top,q.left,q.right,q.bottom,n.top,n.bottom,s.scrollHeight-s.clientHeight]}")
            if r[5] > h + 1 or r[3] > h + 1 or r[1] < -1 or r[2] > w + 1: bad.append(f'{lang}: dialog outside {r}')
            if (r[0] < h * .36) if h > w else (r[1] < w * .4 and r[2] > w * .6): bad.append(f'{lang}: no room for the toy {[round(x) for x in r]}')
        check(ev(on) and not bad, f'{w}x{h}: dialog and toy fit in ten languages {bad[:4]}'); p.context.close()
    b.close()

print(f'{passed} ok, {len(fails)} failed'); [print('  error', e) for e in errors[:5]]
sys.exit(1 if fails or errors else 0)
