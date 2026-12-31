"""Portraits of the characters, taken from the living toy itself (same camera, same light, clear ground): python3 portrait.py KEY … [dist=…] [out=DIR] [shot=1]
Writes game/assets/pics/<key>.webp (900 px) and t/<key>.webp (264 px) of this tree; with out=DIR it only puts <key>.png there. On the home screen the picture gives way to the living toy: with these the change cannot be seen."""
import sys, io, json, threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image, ImageFilter
R = pathlib.Path(__file__).resolve().parents[2]; A = [a for a in sys.argv[1:] if '=' not in a]; K = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); D = K.get('dist', str(R / 'game/dist'))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=D)); threading.Thread(target=srv.serve_forever, daemon=True).start(); E = []
CSS = """html, body, #app { background: transparent !important } #backdrop, #snow, .h5 > :not(.h5-stage), .h5-little, .h5-hero > i { display: none !important } .h5 { display: block !important; padding: 0 !important }
.h5-stage { position: absolute !important; inset: 0 !important } .h5-hero { left: 30px !important; top: 60px !important; bottom: auto !important; width: 450px !important; height: 450px !important; transform: none !important } .h5-hero img { opacity: 0 !important }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for key in A:
        c = b.new_context(viewport={'width': 510, 'height': 580}, device_scale_factor=float(K.get('dsf', 2.4)), has_touch=True); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)[:300]))
        p.route('**/assets/worlds/t/*', lambda r: r.abort())                                                    # no land: the light of the studio
        sv = dict(v=1, level=60, wins=59, born=30, pics={str(i): 3 for i in range(1, 61)}, duel=dict(toy=key), seen=dict(duel=True, isle=True, offer3d=True), settings=dict(style='family', view='2d', theme='light', clock=False))
        p.add_init_script("localStorage['fletch.save.v1'] = " + json.dumps(json.dumps(sv))); p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?debug&ads=off'); p.wait_for_function('() => window.__g', timeout=60000); p.add_style_tag(content=CSS)
        try: p.wait_for_function("() => __g.homeToy.show && document.querySelector('#a-hero.live')", timeout=90000)
        except Exception: print('!!', key, 'did not wake up', E[:2]); c.close(); continue
        who = p.evaluate("() => __g.homeToy.key"); p.wait_for_timeout(300)
        p.evaluate("""() => { const h = __g.homeToy, s = h.show, l = h.toy.life; s.onFrame = () => l.sing(0); h.stand(true); s.stop(); const d = s.stage.draw; s.stage.draw = () => {}; l.look && l.look(0, 0);
          for (let i = 0; i < 900; i++) { s.step(1 / 60); if (i > 240 && l.blinkT < 0 && Math.abs((l.t % 3)) < 3 && i % 60 === 0) break; } s.stage.draw = d; s.step(0.0001); s.stop(); }"""); p.wait_for_timeout(250)
        i = Image.open(io.BytesIO(p.screenshot(omit_background=True, clip=dict(x=30, y=60, width=450, height=450)))).convert('RGBA'); a = i.getbbox(); print(key, who, i.size, a, E[:2], flush=True); E.clear(); c.close()
        if 'out' in K: pathlib.Path(K['out']).mkdir(parents=True, exist_ok=True); i.save(pathlib.Path(K['out']) / f'{key}.png'); continue
        i.resize((900, 900), Image.LANCZOS).save(R / f'game/assets/pics/{key}.webp', quality=88, alpha_quality=92, method=6); i.resize((264, 264), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.6, 45, 1)).save(R / f'game/assets/pics/t/{key}.webp', quality=88, alpha_quality=92, method=6)
    b.close()
