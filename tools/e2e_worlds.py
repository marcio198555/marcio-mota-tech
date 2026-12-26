"""python3 tools/e2e_worlds.py [sheet.jpg] : a new world opens with its film, a touch skips it, the home landscape has depth, everything else stays as it was."""
import functools, http.server, os, pathlib, re, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DIST = f'{ROOT}/game/dist'; bad = 0; shots = []; SLOW = bool(os.environ.get('CI'))
def ok(what, cond):
    global bad; bad += not cond; print(('ok   ' if cond else 'FAIL ') + what)
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=DIST)); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&debug'
# The Chromium of the tests cannot play H.264: it gets the same film as WebM (the content decides, not the name).
webm = '/tmp/e2e-world.webm'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{ROOT}/game/assets/worlds/lagoon-day.mp4', '-vf', 'scale=360:-2', '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '1500k', webm], check=True); FILM = open(webm, 'rb').read()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    def start(theme='light', film=True, **kw):
        c = b.new_context(viewport={'width': 360, 'height': 760}, device_scale_factor=1.5, has_touch=True, locale='en-US', **kw); pg = c.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
        pg.route('**/worlds/*.mp4', lambda r: r.fulfill(status=200, content_type='video/mp4', body=FILM) if film else r.fulfill(status=404)); pg.goto(U); pg.wait_for_timeout(500)
        pg.evaluate("(th)=>__g.setSave({level:21,born:21,wins:20,settings:{sound:false,music:false,haptics:false,lang:'en',theme:th},seen:{pic:true,picAsk:true,lock:true,gate:true,turn:true,double:true,special:true,consent:true}})", theme); pg.wait_for_timeout(300); return c, pg
    snap = lambda pg: shots.append(pg.screenshot(type='jpeg', quality=85))
    st = lambda pg: pg.evaluate("()=>({film:!!document.querySelector('.bd-film.on'),filming:!!document.documentElement.dataset.film,name:document.querySelector('#arrive').className,hud:+getComputedStyle(document.querySelector('#hud-top')).opacity,wait:__g.view.introT0-performance.now(),t:(document.querySelector('.bd-film')||{}).currentTime||0})")
    c, pg = start(); pg.wait_for_timeout(700); snap(pg); d = pg.evaluate("()=>{const k=document.querySelector('.bd-deep');return k?k.className+' '+k.width:'none'}"); ok(f'home: landscape with depth ({d})', 'on' in d.split())
    pg.evaluate("()=>__g.begin('level',21,0)"); t0 = time.time(); pg.wait_for_timeout(900); a = st(pg); snap(pg); ok(f'film runs behind the name {a}', a['film'] and a['filming'] and 'over-film' in a['name'] and a['hud'] < .5 and a['wait'] > 500)
    pg.wait_for_timeout(1300); snap(pg); pg.wait_for_function("()=>!document.documentElement.dataset.film", timeout=9000); took = time.time() - t0; pg.wait_for_timeout(1300); a = st(pg); snap(pg); ok(f'after {took:.1f} s the board stands on the last picture {a}', not a['film'] and not a['filming'] and a['hud'] > .9 and a['wait'] < 0 and pg.evaluate("()=>!document.querySelector('.bd-film')"))
    ok('no errors', not pg.errs); c.close()
    c, pg = start()
    for turn in range(4):  # a slow machine now and then gives the film up before its first picture
        pg.wait_for_timeout(1200); pg.evaluate("()=>{__g.showHome();__g.begin('level',21,0)}"); pg.wait_for_timeout(500)
        if pg.evaluate("()=>document.documentElement.dataset.film==='1'"): break
    pg.touchscreen.tap(180, 380); pg.wait_for_function("()=>!document.querySelector('#arrive').classList.contains('on')", timeout=2600) if not SLOW else pg.wait_for_timeout(2600); a = st(pg); ok(f'a touch skips the film {a}', not a['filming'] and a['wait'] < 0 and 'on' not in a['name'].split()); ok('the skipping touch moves no arrow', pg.evaluate("()=>__g.play.board.remaining===__g.play.total&&__g.play.hearts===3")); c.close()
    c, pg = start(film=False); pg.evaluate("()=>__g.begin('level',21,0)"); pg.wait_for_timeout(2600); a = st(pg); ok(f'a film that is missing: the board comes all the same {a}', not a['filming'] and a['wait'] < 0 and a['hud'] > .9); ok('no errors', not pg.errs); c.close()
    ids = re.findall(r"\{ id: '(\w+)', emoji", (pathlib.Path(ROOT) / 'game/src/worlds.ts').read_text()); films = (pathlib.Path(ROOT) / 'game/src/films-list.ts').read_text(); D = pathlib.Path(ROOT) / 'game/dist/assets/worlds'; miss = [f'{w}{x}' for w in ids for x in ('', '-day') if f"'{w}{x}'" not in films or not (D / f'{w}{x}.mp4').exists() or not (D / f'f/{w}{x}.webp').exists() or not (D / f'4k/{w}{x}.webp').exists() or not (D / f'd/{w}{x}.webp').exists()]; ok(f'all {len(ids)} worlds have their film, its first picture, a picture in 4K and its depth, by day and by night {miss}', len(ids) >= 20 and not miss)
    c, pg = start(reduced_motion='reduce'); pg.evaluate("()=>__g.begin('level',21,0)"); pg.wait_for_timeout(500); a = st(pg); ok(f'calm display: no film {a}', not a['filming'] and a['wait'] <= 0); c.close(); b.close()
if len(sys.argv) > 1:
    import io; from PIL import Image
    ims = [Image.open(io.BytesIO(x)) for x in shots]; w, h = ims[0].size; sh = Image.new('RGB', (len(ims) * (w + 6), h), 'white'); [sh.paste(im, (i * (w + 6), 0)) for i, im in enumerate(ims)]; sh.save(sys.argv[1], quality=85)
print('ALL OK (worlds)' if not bad else f'{bad} FAILED'); sys.exit(bool(bad))
