"""Portraits of the characters, taken from the living toy itself (same camera, a warm neutral room, clear ground):
python3 portrait.py OUTDIR KEY … [tries=8] [dist=…]   → OUTDIR/<key>-0.png … and all moments side by side in <key>-tries.jpg
python3 portrait.py put OUTDIR fox=6 …                → that moment into game/assets/pics/<key>.webp (900 px) and pics/t/<key>.webp (264 px)
On the home screen the picture gives way to the living toy: choose a moment in which it stands upright and looks at us, then the change cannot be seen."""
import sys, io, json, threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image, ImageFilter
R = pathlib.Path(__file__).resolve().parents[2]
if sys.argv[1] == 'put':
    for a in sys.argv[3:]:
        key, n = a.split('='); Q = Image.open(pathlib.Path(sys.argv[2]) / f'{key}-{n}.png'); f, g = R / f'game/assets/pics/{key}.webp', R / f'game/assets/pics/t/{key}.webp'
        Q.resize((900, 900), Image.LANCZOS).save(f, quality=88, alpha_quality=92, method=6); Q.resize((264, 264), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.6, 45, 1)).save(g, quality=88, alpha_quality=92, method=6); print(key, f.stat().st_size, g.stat().st_size)
    sys.exit()
A = [a for a in sys.argv[1:] if '=' not in a]; K = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); D = K.get('dist', str(R / 'game/dist')); OUT = pathlib.Path(A.pop(0)); OUT.mkdir(parents=True, exist_ok=True)
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=D)); threading.Thread(target=srv.serve_forever, daemon=True).start(); E = []
CSS = """html, body, #app { background: transparent !important } #backdrop, #snow, .h5 > :not(.h5-stage), .h5-little, .h5-hero > i { display: none !important } .h5 { display: block !important; padding: 0 !important }
.h5-stage { position: absolute !important; inset: 0 !important } .h5-hero { left: 30px !important; top: 90px !important; bottom: auto !important; width: 450px !important; height: 450px !important; transform: none !important } .h5-hero img { opacity: 0 !important }"""
def room():
    """The « land » that lights them: a bright warm sky, a sand-coloured floor."""
    i = Image.new('RGB', (54, 108)); d = i.load()
    for y in range(108):
        c = (255, 246, 232) if y < 54 else (226, 214, 206) if y < 82 else (176, 146, 122)
        for x in range(54): d[x, y] = c
    b = io.BytesIO(); i.save(b, 'WEBP', lossless=True); return b.getvalue()
ROOM = room(); BIG = 1080
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for key in A:
        c = b.new_context(viewport={'width': 510, 'height': 620}, device_scale_factor=float(K.get('dsf', 2.4)), has_touch=True); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)[:300]))
        p.route('**/assets/worlds/t/*', lambda r: r.fulfill(body=ROOM, content_type='image/webp'))
        sv = dict(v=1, level=60, wins=59, born=30, pics={str(i): 3 for i in range(1, 61)}, duel=dict(toy=key), seen=dict(duel=True, isle=True, offer3d=True), settings=dict(style='family', view='2d', theme='light', clock=False))
        p.add_init_script("localStorage['fletch.save.v1'] = " + json.dumps(json.dumps(sv))); p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?debug&nolite&ads=off'); p.wait_for_function('() => window.__g', timeout=60000); p.add_style_tag(content=CSS)
        try: p.wait_for_function("() => __g.homeToy.show && document.querySelector('#a-hero.live')", timeout=90000)
        except Exception: print('!!', key, 'did not wake up', E[:2]); c.close(); continue
        who = p.evaluate("() => __g.homeToy.key"); p.wait_for_timeout(300)
        if who != key:                                                          # not every figure may be chosen as the player's own (the robot): then it is called to the home by its name
            p.evaluate("(k) => { const h = __g.homeToy, come = h.come.bind(h); h.come = (el, _who, ...rest) => come(el, k, ...rest); __g.homeDemo(); }", key)
            try: p.wait_for_function("(k) => __g.homeToy.key === k && __g.homeToy.show && document.querySelector('#a-hero.live')", arg=key, timeout=90000)
            except Exception: pass
            who = p.evaluate("() => __g.homeToy.key"); p.wait_for_timeout(600)
        if who != key: print('!!', key, 'is not on the page, it shows', who, '(no portrait taken)', flush=True); c.close(); continue
        p.evaluate("""() => { const h = __g.homeToy, s = h.show, l = h.toy.life; s.onFrame = () => l.sing(0); h.stand(true); s.stop(); s.play = () => {}; h.stand = () => {}; window.__draw = s.stage.draw; }""")
        # one moment after the other; between them nothing is drawn, the eyes are open and look at us
        T = []
        for n in range(int(K.get('tries', 8))):
            p.evaluate("""(first) => { const h = __g.homeToy, s = h.show, l = h.toy.life; s.stage.draw = () => {}; l.look && l.look(0, 0);
              for (let i = 0, need = first ? 260 : 75; i < need + 200; i++) { s.step(1 / 60); if (i >= need && !(l.blinkT >= 0)) break; } s.stage.draw = window.__draw; s.step(0.0001); s.stop(); }""", n == 0); p.wait_for_timeout(120)
            i = Image.open(io.BytesIO(p.screenshot(omit_background=True, clip=dict(x=0, y=0, width=510, height=620)))).convert('RGBA'); a = i.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); T.append((a[3] - a[1], n, a, i))
        print(key, who, len(T), 'moments', E[:2], flush=True); E.clear(); c.close(); Z = Image.new('RGB', (len(T) * 260, 316), '#5b78b8')
        for _, n, a, i in T:                                                    # into a square with a little air around, the feet where the old pictures have them
            w, h = a[2] - a[0], a[3] - a[1]; side = round(max(w, h) * 1.06); Q = Image.new('RGBA', (side, side)); Q.paste(i.crop(a), ((side - w) // 2, side - h - round(side * .03))); Q.resize((BIG, BIG), Image.LANCZOS).save(OUT / f'{key}-{n}.png'); j = i.resize((260, 316), Image.LANCZOS); Z.paste(j, (n * 260, 0), j)
        Z.save(OUT / f'{key}-tries.jpg', quality=88)
    b.close()
